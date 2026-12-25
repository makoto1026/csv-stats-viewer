interface LoginScreenProps {
  error: string | null;
  onLogin: () => void;
}

export default function LoginScreen({ error, onLogin }: LoginScreenProps) {
  return (
    <main className="flex items-center justify-center min-h-screen px-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 text-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">分析くん</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-3 mb-6">
          回答シートの閲覧権限があるGoogleアカウントでログインしてください
        </p>
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400 mb-4">
            {error}
          </p>
        )}
        <button
          onClick={onLogin}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
        >
          Googleでログイン
        </button>
      </div>
    </main>
  );
}
