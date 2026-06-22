const countryToCode: Record<string, string> = {
  Argentina: "ar",
  Austria: "at",
  France: "fr",
  Iraq: "iq",
  Norway: "no",
  Senegal: "sn",
  Jordan: "jo",
  Algeria: "dz",
  Portugal: "pt",
  Uzbekistan: "uz",
  England: "gb-eng",
  Ghana: "gh",
  Panama: "pa",
  Croatia: "hr",
  Colombia: "co",
  "DR Congo": "cd",
  "Bosnia and Herzegovina": "ba",
  Qatar: "qa",
  Switzerland: "ch",
  Canada: "ca",
  Scotland: "gb-sct",
  Brazil: "br",
  Morocco: "ma",
  Haiti: "ht",
  "Czech Republic": "cz",
  Mexico: "mx",
  "South Africa": "za",
  "South Korea": "kr",
  Ecuador: "ec",
  Germany: "de",
  Curacao: "cw",
  "Ivory Coast": "ci",
  Tunisia: "tn",
  Netherlands: "nl",
  Japan: "jp",
  Sweden: "se",
  Turkiye: "tr",
  USA: "us",
  Paraguay: "py",
  Australia: "au",
  Uruguay: "uy",
  Spain: "es",
  "Cape Verde": "cv",
  "Saudi Arabia": "sa",
  "New Zealand": "nz",
  Belgium: "be",
  Egypt: "eg",
  Iran: "ir",
}

export function getFlagCode(teamName: string): string | null {
  return countryToCode[teamName] || null
}

import Image from "next/image"

export function FlagIcon({ team, className = "inline-block w-5 h-3.5 rounded-sm" }: { team: string; className?: string }) {
  const code = getFlagCode(team)
  if (!code) return null
  return (
    <Image
      src={`https://flagcdn.com/24x18/${code}.png`}
      alt={team}
      width={24}
      height={18}
      className={className}
      unoptimized
    />
  )
}
