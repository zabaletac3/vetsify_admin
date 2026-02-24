import { Owner } from "@/types/owner";
import { useUpdateOwnerMutation } from "@/core/repositories/ownerRepository";
import { toast } from "sonner";

export const useOwnerService = () => {
  const [updateOwner] = useUpdateOwnerMutation();

  async function updateOwnerService(id: string, data: Partial<Owner>) {
    try {
      const response = await updateOwner({ id, data }).unwrap();
      return response;
    } catch (error: unknown) {
      const message =
        error instanceof Error && "data" in error
          ? (error.data as { message?: string })?.message ||
            "Error al actualizar el propietario"
          : "Error al actualizar el propietario";
      toast.error(message);
      throw new Error(message);
    }
  }

  return {
    updateOwnerService,
  };
};
