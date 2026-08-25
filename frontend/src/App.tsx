import { useEffect, useState } from 'react';
import RegisterUserPage from './RegisterUserPage.tsx';
import UsersPage from './UsersPage.tsx';

type Route = 'search' | 'register';

function routeFromHash(): Route {
  return window.location.hash === '#/register' ? 'register' : 'search';
}

export default function App() {
  const [route, setRoute] = useState<Route>(routeFromHash);

  useEffect(() => {
    const onHashChange = () => setRoute(routeFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return (
    <>
      <nav className="app-nav" aria-label="画面切替">
        <a
          href="#/search"
          className={route === 'search' ? 'is-active' : undefined}
        >
          ユーザー検索
        </a>
        <a
          href="#/register"
          className={route === 'register' ? 'is-active' : undefined}
        >
          ユーザー登録
        </a>
      </nav>
      {route === 'register' ? <RegisterUserPage /> : <UsersPage />}
    </>
  );
}
