export interface AvailableGame {
  id: number;
  name: string;
  description: string;
}

export const availableGames: AvailableGame[] = [
  { id: 1, name: 'Het Laboratorium', description: 'Vind het tegengif voordat de tijd om is.' },
  { id: 2, name: 'De Kluis', description: 'Kraak de code van de bankkluis.' },
  { id: 3, name: 'Ontsnapping', description: 'Ontsnap uit de verlaten gevangenis.' },
  { id: 4, name: 'Het Archief', description: 'Ontrafel het geheim in de oude documenten.' }
];
