import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "@/context/AuthContext";
import AuthLayout from "@/layouts/AuthLayout";
import FormField from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/PasswordInput";
import { photos } from "@/lib/photos";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { email: "", password: "" } });

  const onSubmit = async (data) => {
    try {
      await login(data.email, data.password);
      navigate(location.state?.from || "/app", { replace: true });
    } catch (e) { setError("root", { message: e.friendlyMessage || "Could not log in" }); }
  };

  return (
    <AuthLayout photo={photos.login} heading="Welcome back. Your team is waiting." subheading="Pick up where you left off and see what needs doing today.">
      <Card>
        <CardHeader>
          <CardTitle>Login</CardTitle>
          <CardDescription>Enter the email you signed up with.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            <FormField id="email" label="Email" error={errors.email?.message}>
              <Input id="email" type="email" autoComplete="email" placeholder="you@company.com" aria-invalid={!!errors.email}
                {...register("email", { required: "Enter your email", pattern: { value: /^\S+@\S+\.\S+$/, message: "That email doesn't look right" } })} />
            </FormField>
            <FormField id="password" label="Password" error={errors.password?.message}>
              <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!errors.password}
                {...register("password", { required: "Enter your password" })} />
            </FormField>
            <div className="text-right text-sm"><Link to="/forgot-password" className="font-medium text-brand underline underline-offset-4">Forgot Password?</Link></div>
            {errors.root && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{errors.root.message}</p>}
          </CardContent>
          <CardFooter className="flex-col items-stretch gap-4">
            <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? "Logging in…" : "Login"}</Button>
            <p className="text-center text-sm text-ink/70">New here? <Link to="/register" className="font-semibold text-brand underline underline-offset-4">Register</Link></p>
          </CardFooter>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm"><Link to="/" className="text-ink/60 hover:text-brand">Back to home</Link></p>
    </AuthLayout>
  );
}
