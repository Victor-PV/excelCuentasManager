// Configuración compartida por toda la app: la dirección del Apps Script, la clave donde se
// guarda el token y las abreviaturas de mes. Los tres valores forman parte del acuerdo con la
// hoja de cálculo (ver .claude/knowledge/contracts.md).

/** URL de la web app de Apps Script. Atiende el POST (guardar) y los GET (catálogo y registros). */
export const ENDPOINT = 'https://script.google.com/macros/s/AKfycbz1CX7gEDsORaHnbESVNJ4RtavX1T_WepWClnWsTdtnTUGwrjyha9hArFjej0eczH2H/exec'

/** Clave de localStorage del token. No renombrar: quien tenga la app instalada perdería el token. */
export const CLAVE_TOKEN = 'api-cuentas-token'

/** Abreviaturas de mes que espera y devuelve el Apps Script, de enero a diciembre (no cambiar). */
export const MESES: readonly string[] = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
