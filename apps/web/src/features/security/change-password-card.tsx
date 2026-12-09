'use client';

import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { changePasswordSchema } from '@avishifo/shared';
import { useRouter } from '@/i18n/routing';
import { api, ApiError } from '@/lib/api-client';
import { forceLogoutLocal } from '@/lib/force-logout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';

const formSchema = changePasswordSchema
  .extend({ confirmPassword: z.string().min(8) })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'mismatch',
  });

type FormValues = z.infer<typeof formSchema>;

export function ChangePasswordCard() {
  const t = useTranslations('security');
  const ta = useTranslations('auth');
  const tErr = useTranslations('errors');
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      api.post<{ changed: true }>('/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: async () => {
      toast.success(t('password.changed'));
      await forceLogoutLocal();
      router.replace('/login');
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? tErr(err.code as never) : tErr('INTERNAL_ERROR'));
    },
  });

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <KeyRound className="h-5 w-5 text-primary" />
          {t('password.title')}
        </CardTitle>
        <CardDescription>{t('password.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid max-w-xl gap-4"
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="security-current-password">{ta('currentPassword')}</Label>
            <PasswordInput
              id="security-current-password"
              autoComplete="current-password"
              {...form.register('currentPassword')}
            />
            {form.formState.errors.currentPassword ? (
              <p className="text-sm text-destructive">{t('password.currentRequired')}</p>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="security-new-password">{ta('newPassword')}</Label>
              <PasswordInput
                id="security-new-password"
                autoComplete="new-password"
                {...form.register('newPassword')}
              />
              {form.formState.errors.newPassword ? (
                <p className="text-sm text-destructive">{t('password.hint')}</p>
              ) : (
                <p className="text-xs text-muted-foreground">{t('password.hint')}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="security-confirm-password">{t('password.confirm')}</Label>
              <PasswordInput
                id="security-confirm-password"
                autoComplete="new-password"
                {...form.register('confirmPassword')}
              />
              {form.formState.errors.confirmPassword ? (
                <p className="text-sm text-destructive">{t('password.mismatch')}</p>
              ) : null}
            </div>
          </div>
          <div>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? t('password.saving') : t('password.submit')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
