import asyncio
import json
import os
from datetime import datetime

from playwright.async_api import async_playwright

TARGET_URL = "https://8x5733.com/sportEvents/tournament/football/todayAndAll/25330"
OUTPUT_FILE = "wc_matches.json"

tournament_data = None
odds_per_match = {}


async def _handle_response(response):
    global tournament_data
    url = response.url
    if "gw-nwapi-cf" in url and "/sport/tournament?" in url:
        try:
            body = await response.json()
            if body.get("code") == 0 and "data" in body:
                tournament_data = body["data"]
        except Exception:
            pass


async def _handle_ws_frame(frame):
    global odds_per_match
    raw = str(frame) if hasattr(frame, "payload") else str(frame)
    if 'sendType":"INIT"' in raw and '"market":{' in raw:
        try:
            lines = raw.split("\n")
            body_src = lines[-1].strip().rstrip("\x00")
            if body_src and body_src[0] == "{":
                data = json.loads(body_src)
                iid = data.get("iid")
                if iid:
                    odds_per_match.setdefault(iid, {})
                    odds_per_match[iid].update(data.get("market", {}))
        except Exception:
            pass


def _response_cb(response):
    asyncio.ensure_future(_handle_response(response))


def _ws_cb(ws):
    ws.on("framereceived", lambda f: asyncio.ensure_future(_handle_ws_frame(f)))


def pick_odds(odds):
    result = {"hdp": [], "ou": [], "1x2": {}}

    ah = odds.get("ah", [])
    if isinstance(ah, list):
        for entry in ah:
            result["hdp"].append({
                "line": entry.get("k", ""),
                "home": entry.get("h", ""),
                "away": entry.get("a", ""),
            })

    ou = odds.get("ou", [])
    if isinstance(ou, list):
        for entry in ou:
            result["ou"].append({
                "line": entry.get("k", ""),
                "over": entry.get("ov", ""),
                "under": entry.get("ud", ""),
            })

    m1x2 = odds.get("1x2", {})
    if isinstance(m1x2, dict):
        result["1x2"] = {
            "home": m1x2.get("h", ""),
            "draw": m1x2.get("d", ""),
            "away": m1x2.get("a", ""),
        }

    return result


async def scrape():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent=(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/134.0.0.0 Safari/537.36"
            ),
            viewport={"width": 1280, "height": 720},
        )
        page = await context.new_page()
        page.on("response", _response_cb)
        page.on("websocket", _ws_cb)

        await page.goto(TARGET_URL, wait_until="networkidle", timeout=90000)

        # Scroll gradually to trigger lazy-loaded odds subscriptions
        for step in range(8):
            await page.evaluate(f"window.scrollTo(0, {step * 800})")
            await asyncio.sleep(2)

        await page.evaluate("window.scrollTo(0, 0)")
        await asyncio.sleep(1)

        await browser.close()

    if not tournament_data:
        print("ERROR: No tournament data received")
        return False

    matches_out = []
    for t in tournament_data.get("tournaments", []):
        for m in t.get("matches", []):
            iid = m["iid"]
            home = m["home"]["name"]
            away = m["away"]["name"]
            ts = m.get("kickoffTime", 0)
            dt = datetime.fromtimestamp(ts)
            date_str = dt.strftime("%Y-%m-%d")
            time_str = dt.strftime("%H:%M")

            entry = {
                "match_id": iid,
                "home": home,
                "away": away,
                "date": date_str,
                "time": time_str,
                "odds": pick_odds(odds_per_match.get(iid, {})),
            }
            matches_out.append(entry)

    output = {"matches": matches_out}
    out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), OUTPUT_FILE)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    filled = sum(1 for m in matches_out if m["odds"]["1x2"].get("home"))
    print(f"Saved {len(matches_out)} matches ({filled} with odds) to {OUTPUT_FILE}")
    return True


if __name__ == "__main__":
    success = asyncio.run(scrape())
    if not success:
        exit(1)
