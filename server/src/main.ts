import { createApp } from './create-app';
import { routes } from './routes';

const app = createApp({
	routes,
	// Nobody can sign in yet, so every `account` route answers 401.
	readAccount: async () => null,
});

app.listen(Number(process.env.PORT ?? 3000));
