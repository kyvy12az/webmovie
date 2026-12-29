import { currentAccount } from "./api-client";
import { publicDatabase } from "./account";
let guest: ReturnType<typeof publicDatabase> | undefined;
export async function social<T = boolean>(
  op: string,
  film?: string,
  args: object = {},
): Promise<T> {
  const account = currentAccount();
  const db = account?.db ?? (guest ??= publicDatabase());
  const { data, error } = await db.rpc("mori_social", {
    op,
    film: film ?? null,
    args: { ...args, profile: account?.pid },
  });
  if (error) throw new Error(error.message);
  return data;
}
