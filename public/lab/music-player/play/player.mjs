import { MusicPlayerApp } from "./modules/app.mjs";
import { mountIcons } from "./modules/icons.mjs";

mountIcons();
const app = new MusicPlayerApp();
await app.start();
