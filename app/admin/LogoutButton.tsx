import { signOut } from "./session-actions";

export function LogoutButton({ className }: { className: string }) {
  return <form action={signOut}><button type="submit" className={className}>Sign out</button></form>;
}
