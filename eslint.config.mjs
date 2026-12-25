import nextConfig from "eslint-config-next";

const eslintConfig = [
  ...nextConfig,
  {
    ignores: [".next/*", "node_modules/*", "out/*", ".eve/*", ".output/*"],
  },
];

export default eslintConfig;
