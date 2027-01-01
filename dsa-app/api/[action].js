// All addresses /api/<action> end here. The work is done in lib/server.js.
import { handle } from '../lib/server.js';
export default { fetch: handle };
