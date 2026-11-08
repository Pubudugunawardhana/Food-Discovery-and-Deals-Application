import type { Adapter } from "../lib/types";
import { kfc } from "./kfc";
import { pizzaHut } from "./pizzahut";
import { dominos } from "./dominos";
import { hnb } from "./hnb";
import { comBank } from "./combank";

export const ADAPTERS: Adapter[] = [kfc, pizzaHut, dominos, hnb, comBank];
