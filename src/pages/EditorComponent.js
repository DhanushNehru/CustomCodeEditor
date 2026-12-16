import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSnackbar } from "notistack";
import {
  Avatar,
  Button,
  CircularProgress,
  FormControlLabel,
  Menu,
  MenuItem,
  Slider,
  styled,
  Switch,
  Typography,
} from "@mui/material";
import Box from "@mui/material/Box";
import { Editor } from "@monaco-editor/react";
import { FaPlay, FaFileUpload, FaFileDownload, FaCopy, FaTrash } from "react-icons/fa";
import "@fortawesome/fontawesome-free/css/all.css";

// Local imports after external imports
import GithubSignIn from "../components/GithubSignIn";
import GoogleSignIn from "../components/GoogleSignIn";
import "../components/css/EditorComponent.css";
import EditorThemeSelect from "../components/js/EditorThemeSelect";
import LanguageSelect from "../components/js/LanguageSelect";
import Stars from "../components/js/Stars";
import ToggleTheme from "../components/js/ToggleTheme";
import { defineEditorTheme } from "../components/js/defineEditorTheme";
import { decodeBase64ToUtf8, encodeUtf8ToBase64 } from "../utils/base64";
import {
  EDITOR_THEMES,
  LANGUAGES,
  judge0SubmitUrl,
  rapidApiHost,
  rapidApiKey,
} from "../constants/constants";
import { STARTER_TEMPLATES } from "../constants/starterTemplates";
import { useAuth } from "../context/AuthContext";
import Footer from "../components/Footer";

const StyledButton = styled(Button)({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.5rem",
});

const StyledLayout = styled("div")(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  height: "80%",
  margin: "0.5rem",
  border: `2px solid ${theme.palette.divider}`,
  borderRadius: "1rem",
  "@media (min-width: 1024px)": {
    flexDirection: "row",
    padding: "1.5rem",
    alignItems: "center",
  },
}));

const OutputLayout = styled("div")(({ theme }) => ({
  backgroundColor: theme.palette.background.paper,
  height: "50vh",
  margin: "1rem 0",
  overflow: "auto",
  border: `2px solid ${theme.palette.divider}`,
  borderRadius: "1rem",
  "@media (min-width: 1024px)": {
    height: "30vh",
    padding: "1rem",
  },
}));

const InputLayout = styled("div")(({ theme }) => ({
  backgroundColor: theme.palette.background.paper,
  margin: "1rem 0",
  border: `2px solid ${theme.palette.divider}`,
  borderRadius: "1rem",
  padding: "0.75rem 1rem",
}));

const StyledTextArea = styled("textarea")(({ theme }) => ({
  width: "100%",
  minHeight: "80px",
  background: "transparent",
  color: theme.palette.text.primary,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: "0.5rem",
  padding: "0.5rem",
  fontFamily: "monospace",
  fontSize: "0.9rem",
  resize: "vertical",
  outline: "none",
  marginTop: "0.5rem",
  boxSizing: "border-box",
  "&:focus": {
    borderColor: theme.palette.primary.main,
  },
  "&::placeholder": {
    color: theme.palette.text.secondary,
    opacity: 0.7,
  },
}));

const decodeFormat = (data) => {
  return data ? decodeBase64ToUtf8(data).split("\n") : [];
};

function EditorComponent() {
  const [code, setCode] = useState(null);
  const [stdin, setStdin] = useState("");
  const [isInputOpen, setIsInputOpen] = useState(false);
  const [output, setOutput] = useState([]);
  const [currentLanguage, setCurrentLanguage] = useState(
    LANGUAGES[0].DEFAULT_LANGUAGE
  );
  const [languageDetails, setLanguageDetails] = useState(LANGUAGES[0]);
  const [currentEditorTheme, setCurrentEditorTheme] = useState(
    EDITOR_THEMES[1]
  );
  const [loading, setLoading] = useState(false);
  const [templateMenuAnchor, setTemplateMenuAnchor] = useState(null);
  const { enqueueSnackbar } = useSnackbar();
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const { currentUser, logOut } = useAuth();

  // Editor settings state
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [wordWrap, setWordWrap] = useState(false);
  const [fontSize, setFontSize] = useState(14);

  const styles = {
    languageDropdown: {
      marginTop: "1rem",
      display: "flex",
      alignItems: "center",
    },
  };

  useEffect(() => {
    if (isImportingRef.current) return;

    const selectedLanguage = LANGUAGES.find(
      (lang) => lang.DEFAULT_LANGUAGE === currentLanguage
    );
    setLanguageDetails({
      ...selectedLanguage,
      LANGUAGE_NAME: selectedLanguage.NAME,
    });
    let savedCode = null;
    try {
      savedCode = localStorage.getItem(`code-${selectedLanguage.DEFAULT_LANGUAGE}`);
    } catch (e) {
      enqueueSnackbar("Failed to load saved code. Local storage might be unavailable.", { variant: "error" });
      console.error("Local storage load error:", e);
    }
    

    if (savedCode !== null) {
      setCode(savedCode);
    } else {
      setCode(selectedLanguage.HELLO_WORLD);
    }  }, [currentLanguage, enqueueSnackbar]);

  useEffect(() => {
    let savedStdin = "";
    try {
      savedStdin = localStorage.getItem(`stdin-${currentLanguage}`) || "";
    } catch (e) {
      console.error("Local storage stdin load error:", e);
    }
    setStdin(savedStdin);
  }, [currentLanguage]);

  useEffect(() => {
    const handler = setTimeout(() => {
      try {
        if (stdin) {
          localStorage.setItem(`stdin-${currentLanguage}`, stdin);
        } else {
          localStorage.removeItem(`stdin-${currentLanguage}`);
        }
      } catch (e) {
        console.error("Local storage stdin save error:", e);
      }
    }, 500);

    return () => {
      clearTimeout(handler);
    };
  }, [stdin, currentLanguage]);

  useEffect(() => {
    if (isImportingRef.current) return;

    const handler = setTimeout(() => {
      try {
        if (code) {
          localStorage.setItem(`code-${currentLanguage}`, code);
        } else {
          localStorage.removeItem(`code-${currentLanguage}`);
        }
      } catch (e) {
        enqueueSnackbar("Failed to save code automatically. Local storage might be full or unavailable.", { variant: "error" });
        console.error("Local storage save error:", e);
      }    }, 500); // 500ms debounce

    return () => {
      clearTimeout(handler);
    };
  }, [code, currentLanguage, enqueueSnackbar]);

  const handleEditorThemeChange = async (_, theme) => {
    if (["light", "vs-dark"].includes(theme.ID)) {
      setCurrentEditorTheme(theme);
    } else {
      setCurrentEditorTheme(theme);
      defineEditorTheme(theme).then((_) => setCurrentEditorTheme(theme));
    }
  };

  const getLanguageLogoById = (id) => {
    const language = LANGUAGES.find(
      (lang) => parseInt(lang.ID) === parseInt(id)
    );
    return language ? language.LOGO : null;
  };

  const submitCode = useCallback(async () => {
    console.log("Submitting code..."); // Debug log
    if (!editorRef.current) {
      console.log("Editor reference not available");
      return;
    }
    const codeToSubmit = editorRef.current.getValue();
    if (codeToSubmit === "") {
      enqueueSnackbar("Please enter valid code", { variant: "error" });
      return;
    }
    setLoading(true);
    try {
      const encodedCode = encodeUtf8ToBase64(codeToSubmit);
      const encodedStdin = stdin ? encodeUtf8ToBase64(stdin) : "";
      const response = await fetch(
        `${judge0SubmitUrl}?base64_encoded=true&wait=false&fields=*`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-RapidAPI-Key": rapidApiKey,
            "X-RapidAPI-Host": rapidApiHost,
          },
          body: JSON.stringify({
            source_code: encodedCode,
            language_id: languageDetails.ID,
            stdin: encodedStdin,
            expected_output: "",
          }),
        }
      );

      if (!response.ok) {
        enqueueSnackbar(
          `Failed to create submission. Status code: ${response.status}`,
          { variant: "error" }
        );
        setLoading(false);
        return;
      }
      const data = await response.json();
      const submissionId = data["token"];

      const maxPolls = 15;
      const pollInterval = 1000;
      const isPending = (status) => status && (status.id === 1 || status.id === 2);

      const pollForResult = async (attempt) => {
        try {
          const response = await fetch(
            `${judge0SubmitUrl}/${submissionId}?base64_encoded=true&fields=*`,
            {
              method: "GET",
              headers: {
                "X-RapidAPI-Key": rapidApiKey,
                "X-RapidAPI-Host": rapidApiHost,
              },
            }
          );
          const data = await response.json();
          if (isPending(data.status)) {
            if (attempt >= maxPolls) {
              setOutput([
                "The submission is still running. Please try again in a moment.",
              ]);
              setLoading(false);
              return;
            }
            setOutput([
              `Running... (${data.status && data.status.description ? data.status.description : "waiting"})`,
            ]);
            setTimeout(() => pollForResult(attempt + 1), pollInterval);
            return;
          }
          if (!data.stdout) {
            enqueueSnackbar("Please check the code", { variant: "error" });
            if (data.stderr) {
              setOutput(decodeFormat(data.stderr));
            } else if (data.compile_output) {
              setOutput(decodeFormat(data.compile_output));
            }
          } else {
            setOutput(decodeFormat(data.stdout));
          }
        } catch (error) {
          enqueueSnackbar("Error retrieving output: " + error.message, {
            variant: "error",
          });
        }
        setLoading(false);
      };
      pollForResult(1);
    } catch (error) {
      enqueueSnackbar("Error: " + error.message, { variant: "error" });
    }
  }, [enqueueSnackbar, languageDetails, stdin]);

  // import file
  const [isImporting, setIsImporting] = React.useState(false);
  const isImportingRef = useRef(false);
  const fileInputRef = React.useRef(null);

  const handleFileImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setCode("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    isImportingRef.current = true;
    setIsImporting(true);

    const extension = file.name.split(".").pop().toLowerCase();

    const selectedLanguage = LANGUAGES.find(
      (lang) => lang.EXTENSION === extension
    );
    if (!selectedLanguage) {
      console.error("Unsupported file type");
      enqueueSnackbar("Unsupported file type", { variant: "error" });
      isImportingRef.current = false;
      setIsImporting(false);
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setCurrentLanguage(selectedLanguage.DEFAULT_LANGUAGE);
      setLanguageDetails({
        ...selectedLanguage,
        LANGUAGE_NAME: selectedLanguage.NAME,
      });
      setCode(event.target.result);
      // console.log("file code ", event.target.result);
      setOutput("");
      setIsImporting(false);
    };
    reader.onerror = () => {
      console.error("Error reading file");
      isImportingRef.current = false;
      setIsImporting(false);
    };
    reader.readAsText(file);
  };

  // download file
  const [isDownloading, setDownloading] = React.useState(false);
  const exportFile = () => {
    if (!code) return;

    setDownloading(true);
    const fileContent = code;

    const extension = languageDetails.EXTENSION || "txt";

    const blob = new Blob([fileContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `code.${extension}`;
    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloading(false);
  };

  const handleEditorDidMount = useCallback(
    (editor, monaco) => {
      console.log("Editor mounted"); // Debug log
      editorRef.current = editor;
      monacoRef.current = monaco;
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        console.log("Ctrl+Enter pressed in editor");
        submitCode();
      });
    },
    [submitCode]
  );

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        console.log("Ctrl+Enter pressed globally");
        event.preventDefault();
        submitCode();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [submitCode]);

  useEffect(() => {
    if (editorRef.current && monacoRef.current) {
      const editor = editorRef.current;
      const monaco = monacoRef.current;
      handleEditorDidMount(editor, monaco);
    }
  }, [handleEditorDidMount]);

  function handleLanguageChange(_, value) {
    if (isImporting) return;
    setCurrentLanguage(value.DEFAULT_LANGUAGE);
    setOutput("");
    setCode(code ? code : value.HELLO_WORLD);
  }

  const templates = STARTER_TEMPLATES.filter(
    (template) => template.language === languageDetails.ID
  );

  const loadTemplate = (template) => {
    setTemplateMenuAnchor(null);
    if (isImporting || code === template.code) return;

    const replacesCustomCode = code !== null && code !== languageDetails.HELLO_WORLD;
    if (replacesCustomCode &&
        !window.confirm("Replace your current code with this starter template?")) {
      return;
    }

    // Loading a template resumes the normal autosave path after an import.
    isImportingRef.current = false;
    setCode(template.code);
    setOutput([]);
  };

  const handleSignOut = async () => {
    try {
      await logOut();
    } catch (error) {
      console.log(error);
    }
  };

  // Editor settings handlers
  const handleLineNumbersToggle = (event) => {
    setShowLineNumbers(event.target.checked);
  };

  const handleWordWrapToggle = (event) => {
    setWordWrap(event.target.checked);
  };

  const handleFontSizeChange = (event, newValue) => {
    setFontSize(newValue);
  };

  // Output management handlers
  const copyOutput = async () => {
    if (!output || output.length === 0) {
      enqueueSnackbar("No output to copy", { variant: "warning" });
      return;
    }

    const outputText = Array.isArray(output) ? output.join("\n") : output.toString();
    try {
      await navigator.clipboard.writeText(outputText);
      enqueueSnackbar("Output copied to clipboard!", { variant: "success" });
    } catch (err) {
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement("textarea");
      textArea.value = outputText;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand("copy");
        enqueueSnackbar("Output copied to clipboard!", { variant: "success" });
      } catch (fallbackErr) {
        enqueueSnackbar("Failed to copy output", { variant: "error" });
      }
      document.body.removeChild(textArea);
    }
  };

  const clearOutput = () => {
    setOutput([]);
    enqueueSnackbar("Output cleared", { variant: "info" });
  };

  const renderAuthenticatedContent = () => (
    <>
      <StyledLayout>
        <Editor
          className="editor"
          theme={currentEditorTheme.NAME}
          onMount={handleEditorDidMount}
          value={code}
          onChange={setCode}
          language={languageDetails.DEFAULT_LANGUAGE}
          options={{
            minimap: { enabled: false },
            lineNumbers: showLineNumbers ? "on" : "off",
            wordWrap: wordWrap ? "on" : "off",
            fontSize: fontSize,
          }}
        />
        <div
          className="sidebar"
          style={{ display: "flex", flexDirection: "column" }}
        >
          {/* import and export btn */}
          <div style={{ display: "flex", flexDirection: "row", gap: "0.5rem" }}>
            <StyledButton
              onClick={() => fileInputRef.current.click()}
              disabled={isImporting}
              sx={(theme) => ({
                padding: "8px 10px",
                backgroundColor: theme.palette.primary.main,
                color: theme.palette.primary.contrastText,
                border: `1px solid ${theme.palette.primary.dark}`,
                borderRadius: "8px",
                fontSize: "0.875rem",
                fontWeight: 500,
                cursor: "pointer",
                boxShadow: "0 2px 4px rgba(0, 0, 0, 0.08)",
                transition: "all 0.2s ease",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                "&:hover": {
                  backgroundColor: theme.palette.primary.dark,
                  boxShadow: "0 4px 8px rgba(0, 0, 0, 0.12)",
                  transform: "translateY(-1px)",
                },
                "&:active": {
                  transform: "translateY(0)",
                  boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                },
                "&:disabled": {
                  backgroundColor: theme.palette.action.disabled,
                  color: theme.palette.action.disabledBackground,
                  cursor: "not-allowed",
                  transform: "none",
                },
                "@media (max-width: 768px)": {
                  padding: "8px 12px",
                  fontSize: "0.8125rem",
                },
              })}
            >
              {isImporting ? (
                <>
                  <CircularProgress size={16} color="inherit" />
                  Importing...
                </>
              ) : (
                <>
                  <FaFileUpload fontSize="small" />
                  Import
                </>
              )}
            </StyledButton>
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: "none" }}
              accept={LANGUAGES.map((lang) => `.${lang.EXTENSION}`).join(",")}
              onChange={handleFileImport}
            />

            <StyledButton
              onClick={exportFile}
              sx={(theme) => ({
                padding: "8px 10px",
                backgroundColor: theme.palette.primary.main,
                color: theme.palette.primary.contrastText,
                border: `1px solid ${theme.palette.primary.dark}`,
                borderRadius: "8px",
                fontSize: "0.875rem",
                fontWeight: 500,
                cursor: "pointer",
                boxShadow: "0 2px 4px rgba(0, 0, 0, 0.08)",
                transition: "all 0.2s ease",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                "&:hover": {
                  backgroundColor: theme.palette.primary.dark,
                  boxShadow: "0 4px 8px rgba(0, 0, 0, 0.12)",
                  transform: "translateY(-1px)",
                },
                "&:active": {
                  transform: "translateY(0)",
                  boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                },
                "&:disabled": {
                  backgroundColor: theme.palette.action.disabled,
                  color: theme.palette.action.disabledBackground,
                  cursor: "not-allowed",
                  transform: "none",
                },
                "@media (max-width: 768px)": {
                  padding: "8px 12px",
                  fontSize: "0.8125rem",
                },
              })}
            >
              {isDownloading ? (
                <>
                  <CircularProgress size={16} color="inherit" />
                  Exporting...
                </>
              ) : (
                <>
                  <FaFileDownload fontSize="small" />
                  Export
                </>
              )}
            </StyledButton>
          </div>

          {getLanguageLogoById(languageDetails.ID)}
          <div style={{ fontWeight: "bold" }}>
            {languageDetails.LANGUAGE_NAME}
          </div>
          <div style={styles.languageDropdown}>
            <EditorThemeSelect
              handleEditorThemeChange={handleEditorThemeChange}
              defaultEditorTheme={currentEditorTheme}
            />
          </div>
          <div style={styles.languageDropdown}>
            <LanguageSelect
              handleLanguageChange={handleLanguageChange}
              defaultLanguage={languageDetails}
            />
          </div>

          {templates.length > 0 && (
            <div style={styles.languageDropdown}>
              <Button
                id="starter-templates-button"
                aria-haspopup="menu"
                aria-controls={templateMenuAnchor ? "starter-templates-menu" : undefined}
                aria-expanded={templateMenuAnchor ? "true" : undefined}
                onClick={(event) => setTemplateMenuAnchor(event.currentTarget)}
                disabled={isImporting || code === null}
                size="small"
                color="inherit"
                variant="outlined"
              >
                Templates
              </Button>
              <Menu
                anchorEl={templateMenuAnchor}
                open={Boolean(templateMenuAnchor)}
                onClose={() => setTemplateMenuAnchor(null)}
                slotProps={{
                  list: { id: "starter-templates-menu", "aria-labelledby": "starter-templates-button" },
                }}
              >
                {templates.map((template) => (
                  <MenuItem key={template.id} onClick={() => loadTemplate(template)}>
                    {template.title}
                  </MenuItem>
                ))}
              </Menu>
            </div>
          )}

          {/* Editor Settings Section */}
          <Box
            component="section"
            className="editor-settings"
            aria-labelledby="editor-settings-title"
            sx={{ bgcolor: "background.paper", borderColor: "divider" }}
          >
            <Typography
              component="h2"
              variant="subtitle2"
              id="editor-settings-title"
              className="editor-settings-title"
            >
              Editor Settings
            </Typography>

            <FormControlLabel
              control={
                <Switch
                  checked={showLineNumbers}
                  onChange={handleLineNumbersToggle}
                  size="small"
                />
              }
              label="Line Numbers"
              labelPlacement="start"
              className="editor-settings-control"
            />

            <FormControlLabel
              control={
                <Switch
                  checked={wordWrap}
                  onChange={handleWordWrapToggle}
                  size="small"
                />
              }
              label="Word Wrap"
              labelPlacement="start"
              className="editor-settings-control"
            />

            <Box
              className="editor-settings-font"
              sx={{ borderColor: "divider" }}
            >
              <div className="editor-settings-font-label">
                <Typography variant="body2" id="editor-font-size-label">
                  Font Size
                </Typography>
                <Typography variant="body2" component="span" sx={{ fontWeight: 600 }}>
                  {fontSize}px
                </Typography>
              </div>
              <div className="editor-settings-slider">
                <Slider
                  aria-labelledby="editor-font-size-label"
                  getAriaValueText={(value) => `${value} pixels`}
                  value={fontSize}
                  onChange={handleFontSizeChange}
                  min={12}
                  max={20}
                  step={1}
                  marks={[
                    { value: 12, label: "12" },
                    { value: 14, label: "14" },
                    { value: 16, label: "16" },
                    { value: 18, label: "18" },
                    { value: 20, label: "20" },
                  ]}
                  size="small"
                />
              </div>
            </Box>
          </Box>
          <StyledButton
            sx={(theme) => ({
              marginTop: "1rem",
              padding: "10px 20px",
              bgcolor: theme.palette.text.primary,
              color: theme.palette.background.default,
              border: "none",
              borderRadius: "15px",
              fontSize: "0.8em",
              cursor: "pointer",
              boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
              width: "50%",
              "@media (min-width: 1024px)": {
                width: "100%",
              },
            })}
            onClick={submitCode}
            variant="contained"
            color="primary"
            disabled={loading}
          >
            <span>
              {loading ? <CircularProgress size={13} /> : <FaPlay size="13" />}
            </span>
            Run {languageDetails.LANGUAGE_NAME}
          </StyledButton>
        </div>
      </StyledLayout>
      <InputLayout>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Typography
              variant="h6"
              sx={{ fontSize: "1rem", fontWeight: "bold" }}
            >
              Input (stdin)
            </Typography>
            {stdin.trim() && (
              <Typography
                variant="caption"
                sx={{ color: "text.secondary", fontSize: "0.75rem" }}
              >
                (active)
              </Typography>
            )}
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {isInputOpen && stdin && (
              <Button
                size="small"
                onClick={() => setStdin("")}
                startIcon={<FaTrash />}
                variant="outlined"
                sx={{ minWidth: "auto", padding: "2px 8px", fontSize: "0.75rem" }}
              >
                Clear
              </Button>
            )}
            <Button
              size="small"
              onClick={() => setIsInputOpen((prev) => !prev)}
              variant="outlined"
              sx={{ minWidth: "auto", padding: "2px 8px", fontSize: "0.75rem" }}
            >
              {isInputOpen ? "Hide" : "Show"}
            </Button>
          </div>
        </div>
        {isInputOpen && (
          <StyledTextArea
            aria-label="Standard input"
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            placeholder="Provide program input here before running (e.g. for input(), cin, Scanner)"
            rows={4}
          />
        )}
      </InputLayout>
      <OutputLayout>
        <div className="output-header">
          <Typography
            variant="h6"
            sx={{ fontSize: "1rem", fontWeight: "bold" }}
          >
            Output
          </Typography>
          <div className="output-controls">
            <Button
              size="small"
              onClick={copyOutput}
              startIcon={<FaCopy />}
              variant="outlined"
              sx={{ minWidth: "auto", padding: "4px 8px" }}
            >
              Copy
            </Button>
            <Button
              size="small"
              onClick={clearOutput}
              startIcon={<FaTrash />}
              variant="outlined"
              sx={{ minWidth: "auto", padding: "4px 8px", marginLeft: "0.5rem" }}
            >
              Clear
            </Button>
          </div>
        </div>
        <div className="output-content">
          {Array.isArray(output) && output.length > 0 ? (
            output.map((result, i) => (
              <div key={i} className="output-line">
                {result}
              </div>
            ))
          ) : (
            <div className="output-empty">
              No output yet. Run your code to see results!
            </div>
          )}
        </div>
      </OutputLayout>
    </>
  );

  const renderUnauthenticatedContent = () => (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "50vh",
        flexDirection: "column",
      }}
    >
      <h2>Please sign in to use the Code Editor</h2>
      <GoogleSignIn />
      <br />
      <GithubSignIn />
    </div>
  );

  return (
    <div className="editor-container">
      <Box
        component="header"
        className="editor-header"
        sx={{ borderColor: "divider", bgcolor: "background.paper" }}
      >
        <div className="editor-header-brand">
          <img
            src="./images/custom-code-editor-rounded.svg"
            alt="Custom Code Editor icon"
            width={32}
            height={32}
          />
          <span className="editor-header-title">Custom Code Editor</span>
        </div>
        <div className="editor-header-tools">
          <div className="editor-header-github"><Stars /></div>
          <ToggleTheme />
        </div>
        {currentUser && (
          <div className="editor-header-account">
            <Avatar
              src={currentUser.photoURL}
              alt={currentUser.displayName}
              sx={{ width: 32, height: 32 }}
            />
            <Typography component="span" className="editor-header-welcome">
              Welcome, {currentUser.displayName}
            </Typography>
            <Button
              onClick={handleSignOut}
              variant="outlined"
              size="small"
              sx={{ color: "text.primary", borderColor: "divider", textTransform: "none" }}
            >
              Logout
            </Button>
          </div>
        )}
      </Box>
      {currentUser
        ? renderAuthenticatedContent()
        : renderUnauthenticatedContent()}
      <div className="footer">
        <Footer />
      </div>
    </div>
  );
}

export default EditorComponent;
