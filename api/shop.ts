// Vercel function for the shop
import { handleShop } from './_shop/core.js';

export const GET = (req: Request) => handleShop(req);
export const POST = (req: Request) => handleShop(req);
