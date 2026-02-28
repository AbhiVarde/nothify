import Minimal404 from "./minimal";
import Centered404 from "./centered";
import Illustrated404 from "./illustrated";
import Simple404 from "./simple";
import Elegant404 from "./elegant";
import Retro404 from "./retro";

export const templates = [
  { id: "retro", name: "Retro", component: Retro404, icon: "Retro" },
  {
    id: "illustrated",
    name: "Illustrated",
    component: Illustrated404,
    icon: "Illustrated",
  },
  { id: "elegant", name: "Elegant", component: Elegant404, icon: "Elegant" },
  {
    id: "centered",
    name: "Centered",
    component: Centered404,
    icon: "Centered",
  },
  { id: "minimal", name: "Minimal", component: Minimal404, icon: "Minimal" },
  { id: "simple", name: "Simple", component: Simple404, icon: "Simple" },
];

export {
  Minimal404,
  Centered404,
  Illustrated404,
  Simple404,
  Elegant404,
  Retro404,
};
