import { Token, TokenStage } from "@smartfarmer/contracts";

type StageChangeEmitter = (token: Token, previousStage: TokenStage) => void;

let emitStageChangeFn: StageChangeEmitter | null = null;

export function setStageChangeEmitter(fn: StageChangeEmitter): void {
  emitStageChangeFn = fn;
}

export function emitStageChange(token: Token, previousStage: TokenStage): void {
  if (emitStageChangeFn) {
    emitStageChangeFn(token, previousStage);
  }
}
