export async function signIn(email: string, remember: boolean) {
  await new Promise((r) => setTimeout(r, 450));
  signOut();
  (remember ? localStorage : sessionStorage).setItem("email", email);
}
export function signOut() {
  localStorage.removeItem("email");
  sessionStorage.removeItem("email");
}
