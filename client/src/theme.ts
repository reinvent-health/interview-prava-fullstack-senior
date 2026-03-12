import { createTheme } from "@mantine/core";

export const theme = createTheme({
  primaryColor: "teal",
  fontFamily: '"Plus Jakarta Sans", sans-serif',
  headings: {
    fontFamily: '"Fraunces", serif',
    fontWeight: "700",
  },
  colors: {
    teal: [
      "#e8f8f5",
      "#d5f0ea",
      "#addfd4",
      "#82cfbe",
      "#5cbfaa",
      "#43b39d",
      "#329184",
      "#257168",
      "#19504b",
      "#0e312d",
    ],
    orange: [
      "#fff4e9",
      "#fde6d1",
      "#f9cc9f",
      "#f4b069",
      "#ee983d",
      "#ea881f",
      "#c96b10",
      "#9f530d",
      "#733c09",
      "#472405",
    ],
  },
  defaultRadius: "lg",
  shadows: {
    md: "0 14px 30px rgba(70, 84, 78, 0.10)",
    xl: "0 20px 45px rgba(70, 84, 78, 0.16)",
  },
  components: {
    Button: {
      defaultProps: {
        radius: "xl",
      },
    },
    Paper: {
      defaultProps: {
        radius: "xl",
      },
    },
    TextInput: {
      defaultProps: {
        radius: "xl",
      },
    },
    Textarea: {
      defaultProps: {
        radius: "xl",
      },
    },
  },
});
