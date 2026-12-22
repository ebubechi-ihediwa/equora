import next from 'eslint-config-next';

const config = [...next, { ignores: ['.next/**', 'node_modules/**', 'components/magicui/**', 'components/motion-primitives/**'] }];
export default config;
