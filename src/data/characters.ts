export type CharacterAccessoryType =
  | 'shooting_sleeve'
  | 'led_headband'
  | 'cyber_visor'
  | 'ankle_lightning'
  | 'neon_armband'
  | 'cyber_bracers';

export interface CharacterStats {
  twoPointArc: number;
  paintDunk: number;
  speed: number;
  dribble: number;
  power: number;
  guard: number;
  /** Two-Way Defensive Attributes (v2.1) */
  defense: number;
  reach: number;
  stealPower: number;
}

export interface CharacterProportions {
  /** Real NBA height in meters (e.g. 1.88m Curry to 2.24m Wembanyama) */
  heightMeters: number;
  /** Overall vertical height scale relative to 2.00m baseline */
  heightScale: number;
  /** Shoulder & chest breadth multiplier */
  shoulderWidth: number;
  /** Arm & forearm length multiplier (wingspan) */
  armLength: number;
  /** Torso muscle bulk / depth multiplier */
  torsoBulk: number;
  /** Display wingspan label in meters */
  wingspanMeters: number;
}

export interface CharacterVisualTheme {
  primaryHex: string;
  secondaryHex: string;
  auraHex: string;
  jerseyBgHex: string;
  shortsHex: string;
  skinToneHex: string;
  hairHex: string;
  accessory: CharacterAccessoryType;
  hairStyle: 'fade_curls' | 'short_beard' | 'tall_fade' | 'braids_fade' | 'side_part' | 'high_fade';
}

export interface NBACharacterData {
  id: string;
  name: string;
  shortName: string;
  jerseyName: string;
  jerseyNumber: number;
  nickname: string;
  archetype: string;
  themeLabel: string;
  stats: CharacterStats;
  proportions: CharacterProportions;
  visuals: CharacterVisualTheme;
  brawlerSkill: {
    name: string;
    description: string;
  };
  signatureOverdrive: {
    name: string;
    description: string;
  };
}

export const NBA_CHARACTERS: NBACharacterData[] = [
  {
    id: 'stephen-curry',
    name: 'Stephen Curry',
    shortName: 'S. Curry',
    jerseyName: 'CURRY',
    jerseyNumber: 30,
    nickname: 'Quantum Chef',
    archetype: 'Perimeter Sniper',
    themeLabel: 'Matte Royal Blue & Warm Gold',
    stats: {
      twoPointArc: 98,
      paintDunk: 75,
      speed: 93,
      dribble: 97,
      power: 64,
      guard: 68,
      defense: 76,
      reach: 72,
      stealPower: 84,
    },
    proportions: {
      heightMeters: 1.88,
      heightScale: 0.94,
      shoulderWidth: 0.93,
      armLength: 0.95,
      torsoBulk: 0.91,
      wingspanMeters: 1.92,
    },
    visuals: {
      primaryHex: '#1D4ED8',
      secondaryHex: '#EAB308',
      auraHex: '#1D4ED8',
      jerseyBgHex: '#1E3A8A',
      shortsHex: '#172554',
      skinToneHex: '#C98E5B',
      hairHex: '#1C1613',
      accessory: 'shooting_sleeve',
      hairStyle: 'fade_curls',
    },
    brawlerSkill: {
      name: 'Ankle-Breaker Blink Dash',
      description: 'Manuver crossover kilat yang membuat lawan terpeleset saat menerjang.',
    },
    signatureOverdrive: {
      name: 'Logo Quantum Rain',
      description:
        'Tembakan 2 PT jarak super jauh dari tengah lapangan dengan zona Green Meter melebar 2x lipat.',
    },
  },
  {
    id: 'lebron-james',
    name: 'LeBron James',
    shortName: 'L. James',
    jerseyName: 'JAMES',
    jerseyNumber: 23,
    nickname: 'The Cyber King',
    archetype: 'All-Rounder Juggernaut',
    themeLabel: 'Matte Regal Purple & Gold',
    stats: {
      twoPointArc: 79,
      paintDunk: 96,
      speed: 87,
      dribble: 86,
      power: 96,
      guard: 94,
      defense: 90,
      reach: 90,
      stealPower: 88,
    },
    proportions: {
      heightMeters: 2.06,
      heightScale: 1.03,
      shoulderWidth: 1.15,
      armLength: 1.08,
      torsoBulk: 1.16,
      wingspanMeters: 2.14,
    },
    visuals: {
      primaryHex: '#6D28D9',
      secondaryHex: '#EAB308',
      auraHex: '#6D28D9',
      jerseyBgHex: '#4C1D95',
      shortsHex: '#3B0764',
      skinToneHex: '#693D24',
      hairHex: '#141110',
      accessory: 'led_headband',
      hairStyle: 'short_beard',
    },
    brawlerSkill: {
      name: 'Freight Shoulder Check',
      description: 'Benturan bahu kelas berat yang menghempaskan bek lawan menjauh.',
    },
    signatureOverdrive: {
      name: 'Tomahawk Shockwave',
      description:
        'Slam dunk eksplosif dari jarak jauh yang memicu gelombang kejut AoE di area Paint.',
    },
  },
  {
    id: 'victor-wembanyama',
    name: 'Victor Wembanyama',
    shortName: 'V. Wembanyama',
    jerseyName: 'WEMBY',
    jerseyNumber: 1,
    nickname: 'Alien Zenith',
    archetype: 'Rim Guardian Titan',
    themeLabel: 'Matte Slate & Teal Accent',
    stats: {
      twoPointArc: 83,
      paintDunk: 93,
      speed: 75,
      dribble: 82,
      power: 84,
      guard: 79,
      defense: 99,
      reach: 99,
      stealPower: 86,
    },
    proportions: {
      heightMeters: 2.24,
      heightScale: 1.13,
      shoulderWidth: 0.96,
      armLength: 1.25,
      torsoBulk: 0.89,
      wingspanMeters: 2.44,
    },
    visuals: {
      primaryHex: '#334155',
      secondaryHex: '#14B8A6',
      auraHex: '#14B8A6',
      jerseyBgHex: '#1E293B',
      shortsHex: '#0F172A',
      skinToneHex: '#8C593B',
      hairHex: '#151314',
      accessory: 'cyber_visor',
      hairStyle: 'tall_fade',
    },
    brawlerSkill: {
      name: 'Zero-G Long-Arm Swat',
      description: 'Jangkauan lengan terpanjang dengan radius Jump Block dan kontes terluas.',
    },
    signatureOverdrive: {
      name: 'Sky-Piercer Slam',
      description:
        'Lompatan dunk tinggi dari luar kotak Paint yang tak dapat diblok lawan.',
    },
  },
  {
    id: 'anthony-edwards',
    name: 'Anthony Edwards',
    shortName: 'A. Edwards',
    jerseyName: 'EDWARDS',
    jerseyNumber: 5,
    nickname: 'Ant-Man Surge',
    archetype: 'Hyper-Slasher',
    themeLabel: 'Matte Sky Navy & Street Lime',
    stats: {
      twoPointArc: 84,
      paintDunk: 97,
      speed: 96,
      dribble: 90,
      power: 87,
      guard: 84,
      defense: 85,
      reach: 86,
      stealPower: 91,
    },
    proportions: {
      heightMeters: 1.93,
      heightScale: 0.965,
      shoulderWidth: 1.05,
      armLength: 1.04,
      torsoBulk: 1.05,
      wingspanMeters: 2.06,
    },
    visuals: {
      primaryHex: '#0284C7',
      secondaryHex: '#84CC16',
      auraHex: '#0284C7',
      jerseyBgHex: '#0C4A6E',
      shortsHex: '#082F49',
      skinToneHex: '#5E341E',
      hairHex: '#121010',
      accessory: 'ankle_lightning',
      hairStyle: 'braids_fade',
    },
    brawlerSkill: {
      name: 'Blitz Tackle',
      description: 'Serbuan akselerasi cepat untuk mencuri bola saat transisi.',
    },
    signatureOverdrive: {
      name: 'Posterizer Thunder',
      description:
        'Dunk eksplosif berkecepatan tinggi yang langsung menghancurkan Guard Bar lawan.',
    },
  },
  {
    id: 'luka-doncic',
    name: 'Luka Dončić',
    shortName: 'L. Dončić',
    jerseyName: 'DONČIĆ',
    jerseyNumber: 77,
    nickname: 'Luka Magic',
    archetype: 'Tactical Tempo Master',
    themeLabel: 'Matte Crimson & Cool Chalk',
    stats: {
      twoPointArc: 95,
      paintDunk: 85,
      speed: 78,
      dribble: 95,
      power: 86,
      guard: 93,
      defense: 80,
      reach: 82,
      stealPower: 80,
    },
    proportions: {
      heightMeters: 2.01,
      heightScale: 1.005,
      shoulderWidth: 1.07,
      armLength: 1.03,
      torsoBulk: 1.08,
      wingspanMeters: 2.08,
    },
    visuals: {
      primaryHex: '#BE123C',
      secondaryHex: '#E2E8F0',
      auraHex: '#BE123C',
      jerseyBgHex: '#881337',
      shortsHex: '#4C0519',
      skinToneHex: '#E6B293',
      hairHex: '#5A3D28',
      accessory: 'neon_armband',
      hairStyle: 'side_part',
    },
    brawlerSkill: {
      name: 'Heavy Step-Back Push',
      description: 'Mendorong bek lawan ke belakang sambil step-back untuk ruang tembak 2 PT bersih.',
    },
    signatureOverdrive: {
      name: 'Magic Time-Warp',
      description:
        'Mengubah tempo permainan dan memperlambat gerakan lawan 50% selama 2,5 detik.',
    },
  },
  {
    id: 'giannis-antetokounmpo',
    name: 'Giannis Antetokounmpo',
    shortName: 'G. Antetokounmpo',
    jerseyName: 'GIANNIS',
    jerseyNumber: 34,
    nickname: 'Greek Titan',
    archetype: 'Paint Crusher',
    themeLabel: 'Matte Forest Emerald & Gold',
    stats: {
      twoPointArc: 68,
      paintDunk: 99,
      speed: 90,
      dribble: 84,
      power: 98,
      guard: 95,
      defense: 94,
      reach: 96,
      stealPower: 89,
    },
    proportions: {
      heightMeters: 2.11,
      heightScale: 1.055,
      shoulderWidth: 1.18,
      armLength: 1.15,
      torsoBulk: 1.17,
      wingspanMeters: 2.21,
    },
    visuals: {
      primaryHex: '#047857',
      secondaryHex: '#EAB308',
      auraHex: '#047857',
      jerseyBgHex: '#065F46',
      shortsHex: '#064E3B',
      skinToneHex: '#57301A',
      hairHex: '#121010',
      accessory: 'cyber_bracers',
      hairStyle: 'high_fade',
    },
    brawlerSkill: {
      name: 'Euro-Step Ram',
      description: 'Menerobos benturan pertahanan lawan menuju ring dengan ketahanan fisik tinggi.',
    },
    signatureOverdrive: {
      name: 'Thunder Euro-Slam',
      description:
        'Dunk menerjang area Paint dengan hyper-armor yang menghempaskan lawan keluar garis.',
    },
  },
];
