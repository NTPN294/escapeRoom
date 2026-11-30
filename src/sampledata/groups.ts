export interface Game {
  name: string;
  /** Gespeelde tijd in seconden (tot nu toe, als de game nog niet gedaan is) */
  time: number;
  /** true als de groep de game heeft afgerond */
  completed: boolean;
}

export interface Group {
  id: number;
  name: string;
  members: string[];
  games: Game[];
}

export const groups: Group[] = [
  {
    id: 1,
    name: 'Groep 1',
    members: ['Sanne de Vries', 'Daan Jansen', 'Lisa Bakker'],
    games: [
      { name: 'Het Laboratorium', time: 1520, completed: true },
      { name: 'De Kluis', time: 1835, completed: true },
      { name: 'Ontsnapping', time: 0, completed: false }
    ]
  },
  {
    id: 2,
    name: 'Groep 2',
    members: ['Tim Visser', 'Emma Smit'],
    games: [
      { name: 'De Kluis', time: 1610, completed: true },
      { name: 'Het Laboratorium', time: 0, completed: false }
    ]
  },
  {
    id: 3,
    name: 'Groep 3',
    members: ['Noah de Boer', 'Julia Mulder', 'Sem Bos', 'Fleur Peters'],
    games: [
      { name: 'Ontsnapping', time: 0, completed: false }
    ]
  },
  {
    id: 4,
    name: 'Groep 4',
    members: ['Lucas Hendriks', 'Mila van Dijk', 'Finn Dekker'],
    games: [
      { name: 'Het Laboratorium', time: 1345, completed: true },
      { name: 'Ontsnapping', time: 1780, completed: true },
      { name: 'De Kluis', time: 1925, completed: true },
      { name: 'Het Archief', time: 2260, completed: true }
    ]
  },
  {
    id: 5,
    name: 'Groep 5',
    members: ['Sophie Vermeulen', 'Bram de Groot'],
    games: [
      { name: 'Het Archief', time: 1475, completed: true },
      { name: 'De Kluis', time: 0, completed: false }
    ]
  }
];
