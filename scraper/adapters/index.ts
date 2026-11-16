import type { Adapter } from "../lib/types";
import { kfc } from "./kfc";
import { pizzaHut } from "./pizzahut";
import { dominos } from "./dominos";
import { hnb } from "./hnb";
import { comBank } from "./combank";
import { boc } from "./boc";
import { peoples } from "./peoples";
import { seylan } from "./seylan";
import { ntb } from "./ntb";
import { ndb } from "./ndb";
import { keells } from "./keells";
import { cargills } from "./cargills";
import { sathosa } from "./sathosa";
import { glomark } from "./glomark";

export const ADAPTERS: Adapter[] = [kfc, pizzaHut, dominos, hnb, comBank, boc, peoples, seylan, ntb, ndb, keells, cargills, sathosa, glomark];
