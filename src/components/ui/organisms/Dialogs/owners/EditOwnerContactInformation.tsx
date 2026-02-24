"use client";

import { toast } from "sonner";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";

//? ATOMS
import { Input } from "@/components/ui/atoms/input";
import { Button } from "@/components/ui/atoms/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/atoms/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/atoms/form";

interface EditOwnerContactInformationProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData: {
    email: string;
    phone: string;
    address: string;
  };
  onSave: (data: {
    email: string;
    phone: string;
    address: string;
  }) => Promise<void>;
}

type FormValues = {
  email: string;
  phone: string;
  address: string;
};

export default function EditOwnerContactInformation({
  open,
  onOpenChange,
  initialData,
  onSave,
}: EditOwnerContactInformationProps) {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<FormValues>({
    defaultValues: {
      email: "",
      phone: "",
      address: "",
    },
  });

  // Actualizar el formulario cuando cambien los datos iniciales
  useEffect(() => {
    if (initialData) {
      form.reset({
        email: initialData.email || "",
        phone: initialData.phone || "",
        address: initialData.address || "",
      });
    }
  }, [initialData, form]);

  async function handleSubmit(data: FormValues) {
    setIsLoading(true);
    try {
      await onSave(data);
      onOpenChange(false);
      toast.success("Información de contacto actualizada correctamente");
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Error al actualizar la información de contacto";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar información de contacto</DialogTitle>
          <DialogDescription>
            Modifica la información de contacto del propietario. Los cambios se
            aplicarán inmediatamente.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6"
          >
            <div className="grid grid-cols-2 gap-4">
              {/* Email */}
              <FormField
                control={form.control}
                name="email"
                rules={{
                  required: "El email es obligatorio",
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: "Email inválido",
                  },
                }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: propietario@email.com"
                        type="email"
                        {...field}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Teléfono */}
              <FormField
                control={form.control}
                name="phone"
                rules={{
                  required: "El teléfono es obligatorio",
                  pattern: {
                    value: /^[0-9\s-+()]+$/,
                    message: "Número de teléfono inválido",
                  },
                }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Teléfono</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: 300 123 4567"
                        {...field}
                        disabled={isLoading}
                        onKeyPress={(e) => {
                          // Permitir números, espacios, guiones, paréntesis y +
                          if (!/[0-9\s-+()]/.test(e.key)) {
                            e.preventDefault();
                          }
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Dirección */}
              <FormField
                control={form.control}
                name="address"
                rules={{ required: "La dirección es obligatoria" }}
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Dirección</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: Cra 47 #80-226"
                        {...field}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Guardando..." : "Guardar cambios"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
