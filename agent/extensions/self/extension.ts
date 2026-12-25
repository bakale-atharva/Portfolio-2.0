import selfModification from "eve/extensions/self-modification/local";

/**
 * In development eve offers a helper that edits this project's files. The Twin
 * talks to strangers, so it never gets one.
 */
export default selfModification({ local: { enabled: false } });
