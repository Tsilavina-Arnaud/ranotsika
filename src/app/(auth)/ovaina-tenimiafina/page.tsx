import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChangePasswordForm } from "@/components/forms/change-password-form";

export const metadata = { title: "Ovaina tenimiafina" };
export const instant = false;

export default function ChangePasswordPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl tracking-[-0.03em]">Ovaina ny tenimiafinao</CardTitle>
        <CardDescription>
          Ilaina ny tenimiafina vaovao alohan&apos;ny hidirana amin&apos;ny sehatra.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChangePasswordForm />
      </CardContent>
    </Card>
  );
}
