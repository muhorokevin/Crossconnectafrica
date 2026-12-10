// Vercel function for the disposable camera
import { handleCamera } from './_camera/core.js';

export const GET = (req: Request) => handleCamera(req);
export const POST = (req: Request) => handleCamera(req);
