const messages = {
  rooms: 'No se pudieron revisar las habitaciones. Revisa la conexión de la casa.',
  browse: 'No se pudieron cargar los favoritos y las listas guardadas. Inténtalo de nuevo en un momento.',
  queue: 'No se pudo revisar lo que sigue. Revisa la conexión de la casa.',
  search: 'La búsqueda en Spotify no terminó. Inténtalo de nuevo en un momento.',
  collection: 'No se pudieron cargar las canciones de esta colección. Inténtalo de nuevo en un momento.',
  command: 'La música no pudo completar ese comando del altavoz. Revisa las habitaciones antes de intentar de nuevo.',
  heart: 'No se pudo guardar tu favorito. Inténtalo de nuevo en un momento.',
  target: 'No se pudo seleccionar esa habitación. Revisa la conexión de la casa.',
  keeper: 'No se pudieron cargar o guardar los altavoces de la casa. Inténtalo de nuevo en un momento.',
};
/** Only the Music API boundary constructs these after applying its response policy. */
export class MusicRequestError extends Error {}
export function musicFailure(context: keyof typeof messages, error?: unknown) {
  return error instanceof MusicRequestError ? error.message : messages[context];
}
