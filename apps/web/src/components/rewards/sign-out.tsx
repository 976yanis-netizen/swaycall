import { LogOut } from "lucide-react";
import { signOutOfRewards } from "@/lib/actions/rewards";
import { SubmitButton } from "@/components/forms/form-bits";

export function SignOut() {
  return (
    <form action={signOutOfRewards} className="rw-signout">
      <SubmitButton variant="ghost" size="sm" pendingLabel="Déconnexion…">
        <LogOut className="size-4" />
        Me déconnecter de Rewards
      </SubmitButton>
    </form>
  );
}
