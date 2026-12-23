import { ptBR } from "@clerk/localizations/pt-BR";

// Textos do Clerk em português, com os títulos das nossas telas.
const signInTitles = {
  title: "Que bom ver você de novo",
  subtitle: "Entre para continuar de onde parou.",
};
const signUpTitles = {
  title: "Crie sua conta",
  subtitle: "E encontre seu mais novo amigo.",
};

export const clerkLocalization = {
  ...ptBR,
  formFieldLabel__emailAddress: "Email",
  signIn: {
    ...ptBR.signIn,
    start: {
      ...ptBR.signIn.start,
      ...signInTitles,
      titleCombined: signInTitles.title,
      subtitleCombined: signInTitles.subtitle,
      actionText: "Ainda não tem conta?",
      actionLink: "Cadastre-se",
    },
  },
  signUp: {
    ...ptBR.signUp,
    start: {
      ...ptBR.signUp.start,
      ...signUpTitles,
      titleCombined: signUpTitles.title,
      subtitleCombined: signUpTitles.subtitle,
      actionText: "Já tem conta?",
      actionLink: "Entrar",
    },
  },
};

// Aparência do formulário de entrar e de cadastro. São objetos de estilo, e
// não classes do Tailwind, porque o CSS do Clerk teria prioridade sobre elas.
// As cores são as mesmas do app/globals.css (ink e primary).
const INK = "#2B1710";
const INK_MUTED = "#6B5A52";
const LINK = "#B54424";

const linkStyle = {
  color: LINK,
  fontWeight: 600,
  textDecoration: "underline",
  textUnderlineOffset: "4px",
  "&:hover": { color: INK },
};

// !important onde a regra do próprio Clerk é mais específica que a nossa
const fieldStyle = {
  minHeight: "52px",
  borderWidth: "1px !important",
  borderStyle: "solid",
  borderColor: "#8F7D74",
  boxShadow: "none",
  "&:hover": { borderColor: INK },
};

export const clerkAppearance = {
  layout: {
    logoPlacement: "none", // a logo já está no topo da página
    socialButtonsVariant: "blockButton",
  },
  variables: {
    colorPrimary: INK,
    colorForeground: INK,
    colorMutedForeground: INK_MUTED,
    colorBackground: "#FFFFFF",
    colorInput: "#FFFFFF",
    colorInputForeground: INK,
    borderRadius: "10px",
  },
  elements: {
    // o formulário fica direto na página, sem a caixa com sombra do Clerk
    rootBox: { width: "100%" },
    cardBox: {
      width: "100%",
      maxWidth: "none",
      border: "none",
      borderRadius: 0,
      boxShadow: "none",
      overflow: "visible", // a etiqueta "Último uso" passa da borda
    },
    card: {
      padding: 0,
      overflow: "visible",
      border: "none",
      borderRadius: 0,
      boxShadow: "none",
    },
    header: { textAlign: "left", alignItems: "flex-start" },
    headerTitle: {
      fontFamily: "var(--font-bricolage), sans-serif",
      fontSize: "clamp(34px, 3.4vw, 44px)",
      fontWeight: 700,
      lineHeight: 1.1,
      letterSpacing: "-0.02em",
      textAlign: "left",
      textWrap: "balance",
    },
    headerSubtitle: { color: INK, fontSize: "18px", textAlign: "left" },
    socialButtonsBlockButton: fieldStyle,
    socialButtonsBlockButtonText: {
      color: INK,
      fontSize: "16px",
      fontWeight: 600,
    },
    formFieldLabel: { fontSize: "16px", fontWeight: 600 },
    formFieldInput: fieldStyle,
    formButtonPrimary: {
      minHeight: "52px",
      fontSize: "16px",
      fontWeight: 600,
      backgroundImage: "none",
      border: "none",
      boxShadow: "none",
      "&::before, &::after": { display: "none" }, // degradê e brilho do Clerk
      "&:hover": { backgroundColor: INK_MUTED },
    },
    formFieldAction: linkStyle,
    footer: { background: "none" },
    footerAction: {
      alignSelf: "flex-start",
      margin: 0,
      padding: "16px 0 !important",
    },
    footerActionText: { color: INK, fontSize: "16px" },
    footerActionLink: { ...linkStyle, fontSize: "16px" },
  },
};
