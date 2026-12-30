export interface DailyQuote {
  text: string;
  author: string;
  source?: string;
}

export const DAILY_QUOTES: DailyQuote[] = [
  {
    text: 'Uno no es lo que es por lo que escribe, sino por lo que ha leído.',
    author: 'Jorge Luis Borges',
  },
  {
    text: 'La felicidad de tu vida depende de la calidad de tus pensamientos.',
    author: 'Marco Aurelio',
    source: 'Meditaciones',
  },
  {
    text: 'El secreto de la existencia humana no solo está en vivir, sino en saber para qué se vive.',
    author: 'Fiódor Dostoievski',
    source: 'Los hermanos Karamazov',
  },
  {
    text: 'Lo que me fascina del lenguaje es la forma en que nos permite ordenar el caos.',
    author: 'Roland Barthes',
  },
  {
    text: 'No se nace, se llega a ser. La vida es un proyecto que construimos cada día.',
    author: 'Simone de Beauvoir',
  },
  {
    text: 'Mañana es mejor.',
    author: 'Luis Alberto Spinetta',
    source: 'Pescado Rabioso',
  },
  {
    text: 'Poder decir adiós es crecer.',
    author: 'Gustavo Cerati',
    source: 'Ahí vamos',
  },
  {
    text: 'No te dejes desanimar, no te dejes matar; quedan tantas cosas por hacer.',
    author: 'Charly García',
  },
  {
    text: 'Que el tiempo no te gane; ordená el paso, no corras.',
    author: 'Marco Aurelio',
    source: 'Meditaciones',
  },
  {
    text: 'Siempre imaginé que el Paraíso sería algún tipo de biblioteca.',
    author: 'Jorge Luis Borges',
    source: 'Poema de los dones',
  },
  {
    text: 'Aprender es recordar que todavía queda mundo por descubrir.',
    author: 'Jorge Luis Borges',
  },
  {
    text: 'El que tiene un porqué para vivir puede soportar casi cualquier cómo.',
    author: 'Friedrich Nietzsche',
  },
  {
    text: 'A veces el camino no se ve entero; alcanza con dar bien el próximo paso.',
    author: 'Proverbio sereno',
  },
  {
    text: 'Todo lo que se ordena con calma, termina dando fruto.',
    author: 'Cuaderno de estudio',
  },
  {
    text: 'La disciplina silenciosa supera siempre a la urgencia ruidosa.',
    author: 'Marco Aurelio',
    source: 'Inspirado en Meditaciones',
  },
  {
    text: 'La libertad es lo que haces con lo que han hecho de ti.',
    author: 'Jean-Paul Sartre',
  },
  {
    text: 'La belleza salvará al mundo.',
    author: 'Fiódor Dostoievski',
    source: 'El idiota',
  },
  {
    text: 'Escribí tus días: así no se pierden los detalles que realmente importaron.',
    author: 'Roland Barthes',
    source: 'Inspirado en Diario',
  },
  {
    text: 'Tarda en llegar y al final, al final hay recompensa.',
    author: 'Gustavo Cerati',
    source: 'Zona de promesas',
  },
  {
    text: 'No existe nada más revolucionario que aprender a fondo lo que te apasiona.',
    author: 'Cuaderno de ingeniería',
  },
  {
    text: 'La vida se encoge o se expande en proporción al coraje de cada uno.',
    author: 'Anaïs Nin',
  },
  {
    text: 'Quien comprende un problema con claridad, ya tiene la mitad de la solución.',
    author: 'Fiódor Dostoievski',
  },
  {
    text: 'Cambiar el mundo es posible si primero ordenás tu propia mesa.',
    author: 'Simone de Beauvoir',
    source: 'Inspirado en su obra',
  },
  {
    text: 'El mate, la pausa y el lápiz: tres formas de volver al centro.',
    author: 'Nota argentina',
  },
  {
    text: 'Al menos hoy, no dejes pasar la oportunidad de aprender algo nuevo.',
    author: 'Marco Aurelio',
  },
  {
    text: 'En lo sencillo está la estructura de lo perdurable.',
    author: 'Jorge Luis Borges',
  },
  {
    text: 'Un río no corta la roca por fuerza, sino por constancia.',
    author: 'Proverbio clásico',
  },
  {
    text: 'Estudiar con paciencia es respetar a tu yo del futuro.',
    author: 'Diario de Pierino',
  },
  {
    text: 'Seguir las hojas de un libro o las líneas de un código: ambas son formas de crear sentido.',
    author: 'Roland Barthes',
    source: 'Inspirado en el texto',
  },
  {
    text: 'Las cosas buenas llevan tiempo, constancia y un poco de café o mate.',
    author: 'Nota de jornada',
  },
];

export function getQuoteOfTheDay(date = new Date()): DailyQuote {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return DAILY_QUOTES[dayOfYear % DAILY_QUOTES.length];
}
