import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Globe2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/use-auth";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { useLocale, type Locale } from "@/lib/locale-context";

const loginSchema = z.object({
  phone: z.string().min(10, "Ingiza namba ya simu halali").max(20),
  password: z.string().min(8, "Nenosiri lazima liwe na angalau herufi 8"),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { phone: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    setSubmitting(true);
    setServerError(null);
    try {
      await login({ phone: values.phone.trim(), password: values.password });
      navigate("/website/projects", { replace: true });
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  const isSw = locale === "sw";

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between border-b px-4 md:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
            V
          </div>
          <div className="grid leading-tight">
            <span className="text-sm font-semibold tracking-tight">{t.adminPortal}</span>
            <span className="text-xs text-muted-foreground">VICOBA &middot; Remori</span>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <Globe2 className="size-4" />
              {locale === "sw" ? "Kiswahili" : "English"}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {(["sw", "en"] as Locale[]).map((value) => (
              <DropdownMenuItem key={value} onSelect={() => setLocale(value)}>
                {value === "sw" ? "Kiswahili" : "English"}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <main className="flex flex-1 items-center justify-center p-4 py-10">
        <div className="w-full max-w-sm space-y-6">
          <div className="grid gap-1.5 text-center">
            <h1 className="font-heading text-2xl font-semibold tracking-tight">
              {isSw ? "Ingia kwenye portal" : "Sign in to the portal"}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {isSw
                ? "Tumia akaunti ya staff iliyoidhinishwa. Ruhusa zinakaguliwa na server."
                : "Use an authorized staff account. Roles are enforced on the server."}
            </p>
          </div>

          {serverError ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>{isSw ? "Imeshindikana kuingia" : "Sign-in failed"}</AlertTitle>
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          ) : null}

          <Card>
            <CardContent className="pt-6">
              <form className="grid gap-4" onSubmit={form.handleSubmit(onSubmit)}>
                <FieldGroup>
                  <Controller
                    name="phone"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="phone">
                          {isSw ? "Namba ya simu" : "Phone number"}
                        </FieldLabel>
                        <Input
                          {...field}
                          id="phone"
                          placeholder="+2557XXXXXXXX"
                          autoComplete="username"
                          aria-invalid={fieldState.invalid}
                        />
                        <FieldDescription>
                          {isSw ? "Tumia namba iliyosajiliwa na akaunti ya staff." : "Use the number registered to your staff account."}
                        </FieldDescription>
                        {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                      </Field>
                    )}
                  />
                  <Controller
                    name="password"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="password">
                          {isSw ? "Nenosiri" : "Password"}
                        </FieldLabel>
                        <Input
                          {...field}
                          id="password"
                          type="password"
                          autoComplete="current-password"
                          aria-invalid={fieldState.invalid}
                        />
                        {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                      </Field>
                    )}
                  />
                </FieldGroup>
                <Button type="submit" size="lg" className="w-full" disabled={submitting || !isApiConfigured}>
                  {submitting
                    ? isSw ? "Inangia..." : "Signing in..."
                    : isSw ? "Ingia" : "Sign in"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {!isApiConfigured ? (
            <Alert>
              <AlertCircle className="size-4" />
              <AlertTitle>{t.notConfigured}</AlertTitle>
              <AlertDescription>
                {isSw ? "Weka " : "Set "}
                <code className="rounded bg-muted px-1 py-0.5 text-xs">VITE_API_URL</code>
                {isSw ? " kwenye .env kabla ya kuingia." : " in .env before signing in."}
              </AlertDescription>
            </Alert>
          ) : null}

          <p className="text-center">
            <button
              type="button"
              onClick={() => navigate("/website/projects")}
              className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              {t.previewMode}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
