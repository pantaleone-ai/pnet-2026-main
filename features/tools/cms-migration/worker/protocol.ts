import type {
  ClientMigrationResult,
  MigrationInput,
  MigrationOptions,
  SourceInspection,
} from "../engine/types";

export type MigrationWorkerRequest =
  | { type: "inspect"; input: MigrationInput }
  | { type: "run"; input: MigrationInput; options: MigrationOptions };

export type MigrationWorkerMessage =
  | { type: "inspection"; inspection: SourceInspection }
  | { type: "progress"; completed: number; total: number }
  | { type: "result"; result: ClientMigrationResult }
  | { type: "error"; code: string; message: string };
