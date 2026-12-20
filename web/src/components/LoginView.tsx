import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Center,
  Card,
  VStack,
  Heading,
  Text,
  Button,
  Divider,
  TextInput,
  InputGroup,
  Banner,
  NavIcon,
} from '@astryxdesign/core';
import { colorVars } from '@astryxdesign/core/theme/tokens.stylex';
import { Eye, EyeOff, Folder, Lock, ShieldCheck } from 'lucide-react';
import type { AuthConfig } from '../types';

interface LoginViewProps {
  config: AuthConfig;
  onSuccess: () => void;
}

const styles = stylex.create({
  page: {
    minHeight: '100vh',
    backgroundColor: colorVars['--color-background-body'],
  },
  column: {
    width: '100%',
    maxWidth: 400,
  },
  inputFill: {
    flexGrow: 1,
    minWidth: 0,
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
  const [showPassword, setShowPassword] = useState(false);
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
        setShowPassword(false);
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
    <Center role="main" axis="both" padding={6} xstyle={styles.page}>
      <VStack gap={5} hAlign="center" xstyle={styles.column}>
        <VStack gap={2} hAlign="center">
          <NavIcon icon={<Folder className={stylex.props(styles.iconMd).className} />} />
          <Heading level={1}>ArkFS</Heading>
          <Text type="supporting" color="secondary">
            Self-hosted file browser
          </Text>
        </VStack>

        <Card width="100%" padding={6} elevation="high">
          <VStack gap={5} hAlign="stretch">
            <VStack gap={1} hAlign="center">
              <Heading level={2} accessibilityLevel={1}>
                Welcome back
              </Heading>
              <Text type="supporting" color="secondary">
                Sign in to access your files
              </Text>
            </VStack>

            {config.oidc_enabled && (
              <Button
                variant="primary"
                size="lg"
                width="100%"
                label="Sign in with SSO (OIDC)"
                icon={<ShieldCheck className={stylex.props(styles.iconSm).className} />}
                href="/api/auth/oidc/login"
              />
            )}

            {config.oidc_enabled && config.password_enabled && (
              <Divider label="or continue with password" />
            )}

            {config.password_enabled && (
              <form onSubmit={handleSubmit}>
                <VStack gap={4} hAlign="stretch">
                  <InputGroup label="Access Password" isRequired size="lg">
                    <TextInput
                      type={showPassword ? 'text' : 'password'}
                      label="Access Password"
                      isLabelHidden
                      placeholder="Enter password..."
                      value={password}
                      onChange={(value) => {
                        setPassword(value);
                        if (error) setError(null);
                      }}
                      isRequired
                      hasAutoFocus={!config.oidc_enabled}
                      autoComplete="current-password"
                      containerXstyle={styles.inputFill}
                      width="100%"
                      startIcon={<Lock className={stylex.props(styles.iconSm).className} />}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      isIconOnly
                      label={showPassword ? 'Hide password' : 'Show password'}
                      tooltip={showPassword ? 'Hide password' : 'Show password'}
                      icon={
                        showPassword ? (
                          <EyeOff className={stylex.props(styles.iconSm).className} />
                        ) : (
                          <Eye className={stylex.props(styles.iconSm).className} />
                        )
                      }
                      onClick={() => setShowPassword((prev) => !prev)}
                    />
                  </InputGroup>

                  {error && <Banner status="error" title={error} />}

                  <Button
                    type="submit"
                    variant={config.oidc_enabled ? 'secondary' : 'primary'}
                    size="lg"
                    width="100%"
                    label="Sign In"
                    isLoading={loading}
                  />
                </VStack>
              </form>
            )}
          </VStack>
        </Card>
      </VStack>
    </Center>
  );
}
