// What each beach is like. Directions are degrees clockwise from north.
// facing: from the sand to the sea, measured from OpenStreetMap beach outlines.
// swellFrom -> swellTo: swell directions that reach the beach, running clockwise.
// gain: how much the beach grows (>1) or shrinks (<1) the swell. No source gave a number, so all are 1.
// bestTide: RicoSurf's local advice where it names low tide, otherwise the surf guides.
// reportUrl: a daily report by someone at the beach, only where it is kept up to date (checked 2026-12-22).
// windUrl: wind measured live near the beach.
// confidence: high = two sources agree, medium = one source or partial agreement, low = inferred.
const OSM = 'https://www.openstreetmap.org/'

export const BEACHES = [
  {
    id: 'barra', name: 'Barra da Tijuca', lat: -23.0123, lon: -43.3362,
    facing: 184, swellFrom: 90, swellTo: 225, gain: 1, bestTide: 'low', beginnerDanger: 'low',
    notes: 'Long open sand beach that picks up most swells. Watch for rip currents. Avoid the Quebra-Mar end: strong localism and a sewage outlet.',
    sources: ['https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/barra-posto-5', 'https://surfnerd.com/surf-forecast/barra-da-tijuca', 'https://www.surf-forecast.com/breaks/Barrada-Tijuca', 'https://worldsurfleague.com/posts/116036/rio-break-breakdown', `${OSM}relation/5528552`],
    confidence: 'high',
    windUrl: 'https://www.windguru.cz/263',
  },
  {
    id: 'recreio', name: 'Recreio', lat: -23.0269, lon: -43.4601,
    facing: 157, swellFrom: 90, swellTo: 205, gain: 1, bestTide: 'low', beginnerDanger: 'low',
    notes: 'Open sand beach with surf schools. Some shelter from east wind. Watch for rip currents and rocks.',
    sources: ['https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/recreio-canto', 'https://www.surf-forecast.com/breaks/Recreio', 'https://www.surfmarket.org/it/onde/america/sudamerica/brasil/recreo-dos-bandeirantes', 'https://windy.app/forecast2/spot/660757/Recreio+praia/statistics', `${OSM}way/372177028`],
    confidence: 'medium',
    reportUrl: 'https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/recreio-canto',
  },
  {
    id: 'macumba', name: 'Macumba', lat: -23.0342, lon: -43.4892,
    facing: 165, swellFrom: 135, swellTo: 240, gain: 1, bestTide: 'low', beginnerDanger: 'low',
    notes: 'Popular longboard beach for all levels, and usually calmer near the rock. Busy at weekends.',
    sources: ['https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/macumba-rico-point', 'https://pt.wannasurf.com/spot/South_America/Brazil/Rio_de_Janeiro_City/praia_da_macumba/', 'https://www.surf-forecast.com/breaks/Praia-Da-Macumba', 'https://www.timeout.com/pt/rio-de-janeiro/atraccoes/praia-da-macumba', `${OSM}way/962414400`],
    confidence: 'medium',
    reportUrl: 'https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/macumba-rico-point',
  },
  {
    id: 'prainha', name: 'Prainha', lat: -23.0408, lon: -43.5053,
    facing: 146, swellFrom: 110, swellTo: 200, gain: 1, bestTide: 'any', beginnerDanger: 'medium',
    notes: 'Small bay between rocks, some shelter from west wind. Better suited to experienced surfers: rip currents, localism and weekend crowds.',
    sources: ['https://www.surf-forecast.com/breaks/Prainha-3', 'https://www.beach.com/?p=28072', `${OSM}relation/5538967`],
    confidence: 'medium',
  },
  {
    id: 'grumari', name: 'Grumari', lat: -23.0490, lon: -43.5258,
    facing: 171, swellFrom: 90, swellTo: 225, gain: 1, bestTide: 'mid', beginnerDanger: 'medium',
    notes: 'Wild beach, fine for beginners only when small. Very low tide closes out, very high tide bounces back, and the paddle out can be hard.',
    sources: ['https://surfnerd.com/surf-forecast/grumari', 'https://www.surf-forecast.com/breaks/Grumari', `${OSM}relation/5538963`],
    confidence: 'high',
  },
  {
    id: 'sao-conrado', name: 'São Conrado', lat: -22.9999, lon: -43.2640,
    facing: 170, swellFrom: 90, swellTo: 225, gain: 1, bestTide: 'low', beginnerDanger: 'high',
    notes: 'Heavy waves that break hard close to the sand. For expert surfers. Dirty water after rain, rip currents and localism.',
    sources: ['https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/sao-conrado-canto-esquerdo', 'https://www.surfnerd.com/surf-forecast/sao-conrado', 'https://www.surf-forecast.com/breaks/Sao-Conrado', `${OSM}way/15065321`],
    confidence: 'high',
  },
  {
    id: 'leblon', name: 'Leblon', lat: -22.9875, lon: -43.2218,
    facing: 170, swellFrom: 90, swellTo: 225, gain: 1, bestTide: 'any', beginnerDanger: 'medium',
    notes: 'Intermediate level, with rocks at the west end. Crowded, and often too small outside autumn.',
    sources: ['https://surfnerd.com/surf-forecast/leblon', 'https://www.surf-forecast.com/breaks/Cantodo-Leblon', `${OSM}way/14584821`],
    confidence: 'medium',
  },
  {
    id: 'ipanema', name: 'Ipanema', lat: -22.9869, lon: -43.2045,
    facing: 183, swellFrom: 90, swellTo: 225, gain: 1, bestTide: 'low', beginnerDanger: 'medium',
    notes: 'Changes quickly with the tide, and bigger waves crash close to the sand. Little surf information exists, so trust this one less.',
    sources: ['https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/ipanema-posto-8', 'https://www.beach.com/?p=28072', `${OSM}way/42364539`],
    confidence: 'low',
  },
  {
    id: 'arpoador', name: 'Arpoador', lat: -22.9889, lon: -43.1925,
    facing: 203, swellFrom: 90, swellTo: 235, gain: 1, bestTide: 'low', beginnerDanger: 'low',
    notes: 'Friendly for beginners when small, but one of the most crowded spots in Brazil. On bigger days the current pulls along the rocks.',
    sources: ['https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/arpoador', 'https://surfnerd.com/surf-forecast/arpoador', 'https://en.wannasurf.com/spot/South_America/Brazil/Rio_de_Janeiro_City/arpoador/', `${OSM}way/224432056`],
    confidence: 'medium',
  },
  {
    id: 'itacoatiara', name: 'Itacoatiara (Niterói)', lat: -22.9747, lon: -43.0358,
    facing: 186, swellFrom: 135, swellTo: 225, gain: 1, bestTide: 'low', beginnerDanger: 'high',
    notes: 'Fast, hollow and powerful waves for experienced surfers. A study of fire brigade records found more drowning incidents here than at any other beach it covered in Niterói and Maricá.',
    sources: ['https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/itacoatiara-meio', 'https://pt.wannasurf.com/spot/South_America/Brazil/Rio_de_Janeiro_City/itacoatiara/', 'https://surfnerd.com/surf-forecast/itacoatiara', 'https://oasisbr.ibict.br/vufind/Record/UERJ_11641b5b20e9200a3c9c014514869c5c', `${OSM}way/29148423`],
    confidence: 'high',
    reportUrl: 'https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/itacoatiara-meio',
  },
  {
    id: 'saquarema', name: 'Saquarema (Itaúna)', lat: -22.9356, lon: -42.4601,
    facing: 179, swellFrom: 90, swellTo: 235, gain: 1, bestTide: 'mid', beginnerDanger: 'medium',
    notes: 'Contest beach and a long drive from Rio. Stay in the middle on moderate days: the corners are for confident surfers. Strong currents and a busy local crowd.',
    sources: ['https://surfnerd.com/surf-forecast/itauna', 'https://www.surf-forecast.com/breaks/Itauna', `${OSM}way/46963508`],
    confidence: 'medium',
  },
  {
    id: 'buzios', name: 'Búzios (Geribá)', lat: -22.7797, lon: -41.9092,
    facing: 167, swellFrom: 90, swellTo: 215, gain: 1, bestTide: 'low', beginnerDanger: 'low',
    notes: 'A long drive from Rio. Friendly sand beach with surf schools, very crowded at weekends. Avoid the south end when the tide is falling: a rip current runs there. Go early, before the northeast wind picks up.',
    sources: ['https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/buzios-geriba', 'https://surfnerd.com/surf-forecast/geriba', 'https://www.surf-forecast.com/breaks/Geriba', 'https://en.wannasurf.com/spot/South_America/Brazil/Rio_de_Janeiro_Norte/geriba/', 'https://new-harper.pages.dev/regions/buzios/geriba/', `${OSM}way/162009070`],
    confidence: 'medium',
  },
  {
    id: 'cabo-frio', name: 'Cabo Frio (Praia do Forte)', lat: -22.8867, lon: -42.0178,
    facing: 153, swellFrom: 80, swellTo: 200, gain: 1, bestTide: 'low', beginnerDanger: 'low',
    notes: 'A long drive from Rio. Town beach for beginners and intermediates. Stay away from the rocks, which have sea urchins, and watch for rip currents after storms and for kite surfers on windy afternoons.',
    sources: ['https://ricosurf.com.br/boletim-das-ondas/rio-janeiro/cabo-frio-praia-do-forte', 'https://www.surf-forecast.com/breaks/Praiado-Forte', 'https://www.tripbase.com/destinations/cabo-frio-brazil/surf/', `${OSM}way/293327212`],
    confidence: 'medium',
  },
  {
    id: 'macae', name: 'Macaé (Cavaleiros)', lat: -22.4063, lon: -41.7994,
    facing: 151, swellFrom: 90, swellTo: 200, gain: 1, bestTide: 'high', beginnerDanger: 'medium',
    notes: 'A very long drive from Rio. Short, fast waves that often close all at once. Little surf information exists, so trust this one less.',
    sources: ['https://en.wannasurf.com/spot/South_America/Brazil/Rio_de_Janeiro_Norte/cavaleiros/', 'https://macae.rj.gov.br/city/conteudo/titulo/our-beaches', `${OSM}relation/10593554`],
    confidence: 'low',
  },
]

export const getBeach = id => BEACHES.find(b => b.id === id)
