import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Center,
  Card,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  Divider,
  TextInput,
  Banner,
  NavIcon,
} from '@astryxdesign/core';
import { spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import { Folder, Lock, ShieldCheck } from 'lucide-react';
import type { AuthConfig } from '../types';

interface LoginViewProps {
  config: AuthConfig;
  onSuccess: () => void;
}

const styles = stylex.create({
  page: {
    minHeight: '100vh',
    padding: spacingVars['--spacing-4'],
  },
  iconMd: {
    width: 20,
    height: 20,
  },
  iconSm: {
    width: 16,
    height: 16,
  },
});

export function LoginView({ config, onSuccess }: LoginViewProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        setPassword('');
        onSuccess();
      } else {
        const msg = await res.text();
        setError(msg || 'Invalid password');
      }
    } catch {
      setError('Network error while signing in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Center xstyle={styles.page}>
      <Card width="100%" maxWidth={420} padding={6} elevation="high">
        <VStack gap={5}>
          <HStack gap={3} align="center">
            <NavIcon icon={<Folder className={stylex.props(styles.iconMd).className} />} />
            <VStack gap={0.5}>
              <Heading level={1}>ArkFS</Heading>
              <Text type="supporting">Sign in to access your files</Text>
            </VStack>
          </HStack>

          {config.oidc_enabled && (
            <Button
              variant="primary"
              width="100%"
              label="Sign in with SSO (OIDC)"
              icon={<ShieldCheck className={stylex.props(styles.iconSm).className} />}
              href="/api/auth/oidc/login"
            />
          )}

          {config.oidc_enabled && config.password_enabled && (
            <Divider label="or password" />
          )}

          {config.password_enabled && (
            <form onSubmit={handleSubmit}>
              <VStack gap={4}>
                <TextInput
                  type="password"
                  label="Access Password"
                  placeholder="Enter password..."
                  value={password}
                  onChange={setPassword}
                  isRequired
                  hasAutoFocus={!config.oidc_enabled}
                  startIcon={<Lock className={stylex.props(styles.iconSm).className} />}
                />

                {error && <Banner status="error" title={error} />}

                <Button
                  type="submit"
                  variant={config.oidc_enabled ? 'secondary' : 'primary'}
                  width="100%"
                  label="Sign In"
                  isLoading={loading}
                />
              </VStack>
            </form>
          )}
        </VStack>
      </Card>
    </Center>
  );
}
