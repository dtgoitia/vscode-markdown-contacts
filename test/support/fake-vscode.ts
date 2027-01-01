// A fake of the parts of the `vscode` API the extension uses, served for the
// specifier `vscode` by ./vscode-hook.ts. `node --test` runs every .ts file
// under test/, so loading this module has no side effects.

export interface FakeDocument {
  isClosed: boolean;
  getText(): string;
}

export interface FakeCompletionItem {
  label: string;
  filterText?: string;
  insertText?: string;
}

interface FakeProvider {
  provideCompletionItems(...args: unknown[]): FakeCompletionItem[];
}

interface FakeConfigurationChange {
  affectsConfiguration(section: string): boolean;
}

type Listener<T> = (value: T) => unknown;

export const CompletionItemKind = { Text: 0 } as const;

export class CompletionItem implements FakeCompletionItem {
  label: string;
  kind: number;
  filterText?: string;
  insertText?: string;
  constructor(label: string, kind: number) {
    this.label = label;
    this.kind = kind;
  }
}

/** The fake's state, for tests to drive and inspect. */
export const fake = {
  configuration: new Map<string, unknown>(),
  errorMessages: [] as string[],
  providers: [] as { provider: FakeProvider; triggers: string[] }[],
  openListeners: [] as Listener<FakeDocument>[],
  saveListeners: [] as Listener<FakeDocument>[],
  configurationListeners: [] as Listener<FakeConfigurationChange>[],
  reset(): void {
    this.configuration.clear();
    this.errorMessages.length = 0;
    this.providers.length = 0;
    this.openListeners.length = 0;
    this.saveListeners.length = 0;
    this.configurationListeners.length = 0;
    window.activeTextEditor = undefined;
  },
  document(text: string): FakeDocument {
    return { isClosed: false, getText: () => text };
  },
  open(document: FakeDocument): void {
    for (const listener of this.openListeners) listener(document);
  },
  save(document: FakeDocument): void {
    for (const listener of this.saveListeners) listener(document);
  },
  changeConfiguration(key: string, value: unknown): void {
    this.configuration.set(key, value);
    const change = {
      affectsConfiguration: (section: string) => key.startsWith(`${section}.`),
    };
    for (const listener of this.configurationListeners) listener(change);
  },
};

function subscribe<T>(listeners: Listener<T>[], listener: Listener<T>) {
  listeners.push(listener);
  return { dispose: () => {} };
}

export const languages = {
  registerCompletionItemProvider(
    _selector: unknown,
    provider: FakeProvider,
    ...triggers: string[]
  ) {
    fake.providers.push({ provider, triggers });
    return { dispose: () => {} };
  },
};

export const workspace = {
  getConfiguration(section: string) {
    return {
      get<T>(key: string, defaultValue?: T): T | undefined {
        const value = fake.configuration.get(`${section}.${key}`);
        return value === undefined ? defaultValue : (value as T);
      },
    };
  },
  onDidOpenTextDocument: (listener: Listener<FakeDocument>) =>
    subscribe(fake.openListeners, listener),
  onDidSaveTextDocument: (listener: Listener<FakeDocument>) =>
    subscribe(fake.saveListeners, listener),
  onDidChangeConfiguration: (listener: Listener<FakeConfigurationChange>) =>
    subscribe(fake.configurationListeners, listener),
};

export const window = {
  activeTextEditor: undefined as { document: FakeDocument } | undefined,
  createOutputChannel: () => ({ appendLine: () => {} }),
  showErrorMessage(message: string): void {
    fake.errorMessages.push(message);
  },
};
