/** Tells the public site's scripts to show the edit buttons. Holds nothing and grants nothing. */
export const editorCookie = (on: boolean, secure: boolean) => `akrish_edit=${on ? 1 : ""}; Path=/; SameSite=Lax; Max-Age=${on ? 14 * 24 * 60 * 60 : 0}${secure ? "; Secure" : ""}`;
