import { Helmet, SelectLang } from '@umijs/max';
import { createStyles } from 'antd-style';
import type { ReactNode } from 'react';
import { Footer } from '@/components';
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
}));

interface AuthPageProps {
  children: ReactNode;
  pageTitle: string;
}

const AuthPage = ({ children, pageTitle }: AuthPageProps) => {
  const { styles } = useStyles();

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
