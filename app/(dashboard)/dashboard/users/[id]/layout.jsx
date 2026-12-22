// O perfil do doador abre sem login (é linkado na página do pet), mas não
// entra no Google: nome, cidade e bio de uma pessoa não devem aparecer numa
// busca pelo nome dela.
export const metadata = {
  title: "Perfil",
  robots: { index: false, follow: true },
};

export default function UserProfileLayout({ children }) {
  return children;
}
