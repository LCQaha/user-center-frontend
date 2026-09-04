import { Helmet, SelectLang } from '@umijs/max';
import { Alert, Button } from 'antd';
import { createStyles } from 'antd-style';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Footer } from '@/components';
import {
  ensureCsrfToken,
  getCsrfReachability,
  subscribeCsrfReachability,
} from '@/utils/csrf';
import { BACKEND_DOWN_COPY } from '@/utils/requestError';
import Settings from '../../../../config/defaultSettings';

const useStyles = createStyles(({ token }) => ({
  lang: {
    width: 42,
    height: 42,
    lineHeight: '42px',
    position: 'fixed',
    right: 16,
    borderRadius: token.borderRadius,
    ':hover': {
      backgroundColor: token.colorBgTextHover,
    },
  },
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    overflow: 'auto',
    backgroundImage:
      "url('https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/V-_oS6r-i7wAAAAAAAAAAAAAFl94AQBr')",
    backgroundSize: '100% 100%',
  },
  bannerWrap: {
    width: 'min(560px, 86vw)',
    margin: '12px auto 0',
    flexShrink: 0,
  },
}));

interface AuthPageProps {
  children: ReactNode;
  pageTitle: string;
}

const AuthPage = ({ children, pageTitle }: AuthPageProps) => {
  const { styles } = useStyles();
  const [backendDown, setBackendDown] = useState(
    getCsrfReachability() === 'down',
  );

  // 订阅 CSRF 探测结果：应用启动探测（或登录/注册失败标记）一旦判定
  // 后端不可达，登录/注册页顶部立即出现提示条，无需先提交表单。
  useEffect(() => {
    return subscribeCsrfReachability((state) => {
      setBackendDown(state === 'down');
    });
  }, []);

  const handleRetry = async () => {
    await ensureCsrfToken(true);
  };

  return (
    <div className={styles.container}>
      <Helmet>
        <title>
          {pageTitle}
          {Settings.title && ` - ${Settings.title}`}
        </title>
      </Helmet>
      <div className={styles.lang} data-lang>
        {SelectLang && <SelectLang />}
      </div>
      {backendDown && (
        <div className={styles.bannerWrap}>
          <Alert
            showIcon
            type="error"
            message={BACKEND_DOWN_COPY.title}
            description={BACKEND_DOWN_COPY.description}
            action={
              <Button size="small" onClick={() => void handleRetry()}>
                {BACKEND_DOWN_COPY.retry}
              </Button>
            }
          />
        </div>
      )}
      <div
        style={{
          flex: '1',
          padding: '32px 0',
        }}
      >
        {children}
      </div>
      <Footer />
    </div>
  );
};

export default AuthPage;
