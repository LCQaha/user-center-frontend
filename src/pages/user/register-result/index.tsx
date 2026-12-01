import { Link, useSearchParams } from '@umijs/max';
import { Button, Result } from 'antd';
import React from 'react';
import useStyles from './style.style';

const RegisterResult: React.FC<Record<string, unknown>> = () => {
  const { styles } = useStyles();
  const [params] = useSearchParams();

  const actions = (
    <div className={styles.actions}>
      <Link to="/user/login" prefetch>
        <Button size="large" type="primary">
          前往登录
        </Button>
      </Link>
    </div>
  );

  const account = params?.get('account') || '新账号';
  return (
    <Result
      className={styles.registerResult}
      status="success"
      title={
        <div className={styles.title}>
          <span>账号 {account} 注册成功</span>
        </div>
      }
      subTitle="登录时可输入账号或当前绑定的邮箱，再输入密码。"
      extra={actions}
    />
  );
};
export default RegisterResult;
