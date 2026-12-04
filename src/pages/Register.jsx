import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "@/context/AuthContext";
import AuthLayout from "@/layouts/AuthLayout";
import FormField from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/PasswordInput";
import { photos } from "@/lib/photos";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function Register() {
  const navigate = useNavigate();
  const { register: signUp } = useAuth();
  const { register, handleSubmit, getValues, setError, formState: { errors, isSubmitting } } =
    useForm({ defaultValues: { fullName: "", email: "", password: "", confirmPassword: "" } });

  const onSubmit = async (data) => {
    try {
      await signUp(data.fullName.trim(), data.email.trim(), data.password);
      navigate("/app", { replace: true });
    } catch (e) { setError("root", { message: e.friendlyMessage || "Could not sign up" }); }
  };

  return (
    <AuthLayout photo={photos.register} heading="Set up your team in a few minutes." subheading="Add your people, create the first task and see how it feels.">
      <Card>
        <CardHeader>
          <CardTitle>Create your account</CardTitle>
          <CardDescription>It is free to start.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            <FormField id="fullName" label="Full name" error={errors.fullName?.message}>
              <Input id="fullName" placeholder="Priya Raman" aria-invalid={!!errors.fullName}
                {...register("fullName", { required: "Enter your full name", minLength: { value: 3, message: "Use at least 3 characters" } })} />
            </FormField>
            <FormField id="email" label="Email" error={errors.email?.message}>
              <Input id="email" type="email" placeholder="you@company.com" aria-invalid={!!errors.email}
                {...register("email", { required: "Enter your email", pattern: { value: /^\S+@\S+\.\S+$/, message: "That email doesn't look right" } })} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="password" label="Password" error={errors.password?.message}>
                <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password}
                  {...register("password", { required: "Choose a password", minLength: { value: 8, message: "Use at least 8 characters" }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || "Use at least one letter and one number" })} />
              </FormField>
              <FormField id="confirmPassword" label="Confirm password" error={errors.confirmPassword?.message}>
                <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!errors.confirmPassword}
                  {...register("confirmPassword", { required: "Type the password again", validate: (v) => v === getValues("password") || "Passwords don't match" })} />
              </FormField>
            </div>
            <p className="text-xs text-ink/55">Your password is stored in a scrambled (hashed) form. Nobody can read it, not even us. The first person to sign up becomes the admin.</p>
            {errors.root && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{errors.root.message}</p>}
          </CardContent>
          <CardFooter className="flex-col items-stretch gap-4">
            <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? "Creating account…" : "Create Account"}</Button>
            <p className="text-center text-sm text-ink/70">Already have an account? <Link to="/login" className="font-semibold text-brand underline underline-offset-4">Login</Link></p>
          </CardFooter>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm"><Link to="/" className="text-ink/60 hover:text-brand">Back to home</Link></p>
    </AuthLayout>
  );
}
