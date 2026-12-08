import { Link } from "react-router-dom";
import AuthLayout from "@/layouts/AuthLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

// There is no email service yet, so an admin sets a new password on the Accounts page.
export default function ForgotPassword() {
  return (
    <AuthLayout heading="Don't worry, it happens to everyone.">
      <Card>
        <CardHeader>
          <CardTitle>Forgot your password?</CardTitle>
          <CardDescription>Ask your team admin to set a new password for you.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-ink/75">
          <p>An admin can open <strong>Accounts</strong> in the app and type a new password for your account.</p>
          <p>After that, log in with the new password and change it to your own on the <strong>My profile</strong> page.</p>
        </CardContent>
        <CardFooter><Button asChild size="lg" className="w-full"><Link to="/login">Back to Login</Link></Button></CardFooter>
      </Card>
    </AuthLayout>
  );
}
