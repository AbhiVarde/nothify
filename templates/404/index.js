import Minimal404 from "./minimal";
import Centered404 from "./centered";
import Illustrated404 from "./illustrated";
import Simple404 from "./simple";
import Elegant404 from "./elegant";

export const templates = [
  {
    id: "minimal",
    name: "Minimal",
    description: "Clean and simple design",
    component: Minimal404,
    icon: "Minimal",
  },
  {
    id: "centered",
    name: "Centered",
    description: "Classic centered layout",
    component: Centered404,
    icon: "Centered",
  },
  {
    id: "illustrated",
    name: "Illustrated",
    description: "Large typography with message",
    component: Illustrated404,
    icon: "Illustrated",
  },
  {
    id: "simple",
    name: "Simple",
    description: "Ultra minimal design",
    component: Simple404,
    icon: "Simple",
  },
  {
    id: "elegant",
    name: "Elegant",
    description: "Sophisticated layout",
    component: Elegant404,
    icon: "Elegant",
  },
];

export { Minimal404, Centered404, Illustrated404, Simple404, Elegant404 };
