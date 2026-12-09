'use client';

import { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { z } from 'zod';
import { useRouter } from '@/i18n/routing';
import { forceLogoutLocal } from '@/lib/force-logout';
import { useAuthStore } from '@/stores/auth-store';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { settingsApi, type UserRow } from '../api';
import { useApiErrorToast } from '../hooks';

const schema = z
  .object({
    password: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'mismatch',
  });

type FormValues = z.infer<typeof schema>;

export interface ResetPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserRow | null;
}

export function ResetPasswordDialog({ open, onOpenChange, user }: ResetPasswordDialogProps) {
  const t = useTranslations('settings');
  const errorToast = useApiErrorToast();
  const queryClient = useQueryClient();
  const router = useRouter();
  const selfId = useAuthStore((state) => state.user?.id);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({ password: '', confirmPassword: '' });
  }, [open, user?.id]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      if (!user) throw new Error('user required');
      return settingsApi.updateUser(user.id, { password: values.password });
    },
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(t('users.passwordReset'));
      onOpenChange(false);
      if (user && user.id === selfId) {
        await forceLogoutLocal();
        router.replace('/login');
      }
    },
    onError: errorToast,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('users.resetPasswordTitle')}</DialogTitle>
          <DialogDescription>
            {t('users.resetPasswordDesc', { name: user?.fullName ?? '' })}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="reset-password">{t('users.password')}</Label>
            <PasswordInput
              id="reset-password"
              autoComplete="new-password"
              autoFocus
              {...form.register('password')}
            />
            {form.formState.errors.password ? (
              <p className="text-sm text-destructive">{t('users.passwordHint')}</p>
            ) : (
              <p className="text-xs text-muted-foreground">{t('users.passwordHint')}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="reset-password-confirm">{t('users.confirmPassword')}</Label>
            <PasswordInput
              id="reset-password-confirm"
              autoComplete="new-password"
              {...form.register('confirmPassword')}
            />
            {form.formState.errors.confirmPassword ? (
              <p className="text-sm text-destructive">{t('users.passwordMismatch')}</p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              {t('form.cancel')}
            </Button>
            <Button type="submit" disabled={mutation.isPending || !user}>
              {t('users.resetPassword')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
