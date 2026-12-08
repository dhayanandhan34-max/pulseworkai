import { useState } from "react";
import { useForm } from "react-hook-form";
import Avatar from "@/components/Avatar";
import FormField from "@/components/FormField";
import ImagePicker from "@/components/ImagePicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";

function DetailsCard() {
  const { user, updateProfile } = useAuth();
  const { notify } = useData();
  const [pic, setPic] = useState({ file: null, removed: false });
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { fullName: user.fullName } });

  const save = async ({ fullName }) => {
    try {
      await updateProfile({ fullName: fullName.trim(), file: pic.file, removeImage: pic.removed });
      setPic({ file: null, removed: false });
      notify("Profile saved");
    } catch (e) { setError("root", { message: e.friendlyMessage }); }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <Avatar name={user.fullName} src={user.avatarUrl} size={56} />
          <div>
            <CardTitle className="text-xl">{user.fullName}</CardTitle>
            <CardDescription>{user.email} · <Badge variant={user.role === "admin" ? "warn" : "neutral"}>{user.role === "admin" ? "Admin" : user.role === "manager" ? "Manager" : "Employee"}</Badge></CardDescription>
          </div>
        </div>
      </CardHeader>
      <form onSubmit={handleSubmit(save)} noValidate>
        <CardContent className="space-y-4">
          <FormField id="fullName" label="Your name" error={errors.fullName?.message}>
            <Input id="fullName" aria-invalid={!!errors.fullName} {...register("fullName", { required: "Enter your name", minLength: { value: 3, message: "Use at least 3 characters" } })} />
          </FormField>
          <ImagePicker round label="Profile photo" currentUrl={user.avatarUrl} file={pic.file} removed={pic.removed} onChange={setPic} />
          {errors.root && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{errors.root.message}</p>}
        </CardContent>
        <CardFooter><Button type="submit" variant="accent" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save profile"}</Button></CardFooter>
      </form>
    </Card>
  );
}

function PasswordCard() {
  const { changePassword } = useAuth();
  const { notify } = useData();
  const { register, handleSubmit, getValues, reset, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { currentPassword: "", newPassword: "", confirm: "" } });

  const save = async (d) => {
    try { await changePassword(d.currentPassword, d.newPassword); reset(); notify("Password changed"); }
    catch (e) { setError("root", { message: e.friendlyMessage }); }
  };

  return (
    <Card>
      <CardHeader><CardTitle className="text-xl">Change password</CardTitle></CardHeader>
      <form onSubmit={handleSubmit(save)} noValidate>
        <CardContent className="space-y-4">
          <FormField id="currentPassword" label="Current password" error={errors.currentPassword?.message}>
            <Input id="currentPassword" type="password" autoComplete="current-password" {...register("currentPassword", { required: "Enter your current password" })} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="newPassword" label="New password" error={errors.newPassword?.message}>
              <Input id="newPassword" type="password" autoComplete="new-password" {...register("newPassword", { required: "Choose a new password", minLength: { value: 8, message: "Use at least 8 characters" }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || "Use at least one letter and one number" })} />
            </FormField>
            <FormField id="confirm" label="Type it again" error={errors.confirm?.message}>
              <Input id="confirm" type="password" autoComplete="new-password" {...register("confirm", { required: "Type the new password again", validate: (v) => v === getValues("newPassword") || "Passwords don't match" })} />
            </FormField>
          </div>
          {errors.root && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{errors.root.message}</p>}
        </CardContent>
        <CardFooter><Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Change password"}</Button></CardFooter>
      </form>
    </Card>
  );
}

export default function Profile() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-extrabold text-brand-deep">My profile</h1>
      <DetailsCard />
      <PasswordCard />
    </div>
  );
}
