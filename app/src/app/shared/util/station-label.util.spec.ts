import { stationLabel } from './station-label.util';

describe('stationLabel', () => {
  const label = (becken: string, bad: string, ort: string) => {
    const { title, place } = stationLabel({ becken, bad, ort });
    return [title, place];
  };

  it('uses the water when it has a name', () => {
    expect(label('Bodensee', 'Strandbad Buchhorn', 'Arbon')).toEqual(['Bodensee', 'Arbon · Strandbad Buchhorn']);
    expect(label('Aare Marzili', 'Stadt Bern', 'Bern')).toEqual(['Aare Marzili', 'Bern']);
  });

  it('uses the bath when the basin is generic', () => {
    expect(label('Schwimmerbecken (50m)', 'Freibad Auhof', 'Zürich')).toEqual(['Freibad Auhof', 'Zürich · Schwimmerbecken (50m)']);
  });

  it('uses the town when nothing has a name', () => {
    expect(label('Schwimmbecken', 'Schwimmbad', 'Biel')).toEqual(['Biel', 'Schwimmbad · Schwimmbecken']);
    expect(label('Hallenbad', 'Hallen- und Freibad', 'Brugg')).toEqual(['Brugg', 'Hallen- und Freibad · Hallenbad']);
  });

  it('does not repeat itself', () => {
    expect(label('Inn', 'Inn', 'S-chanf')).toEqual(['Inn', 'S-chanf']);
  });
});
