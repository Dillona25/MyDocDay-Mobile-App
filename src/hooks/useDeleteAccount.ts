import { deleteUserAccount } from "@/api/users/delete-account";
import { useMutation } from "@tanstack/react-query";

export function useDeleteAccount() {
  return useMutation({
    mutationFn: (variables: Parameters<typeof deleteUserAccount>) =>
      deleteUserAccount(...variables),
  });
}
