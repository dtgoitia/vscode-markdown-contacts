import type { Configuration } from "./config.ts";
import { ContactManager } from "./contacts.ts";

interface Args {
  config: Configuration;
}

interface App {
  contactManager: ContactManager;
}

export function initialize({ config }: Args): App {
  const contactManager = new ContactManager();

  contactManager.batchAdd(config.contacts);

  return { contactManager };
}
