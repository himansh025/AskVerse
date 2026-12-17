import Markdown from "react-markdown";
export default function Text({ children }: { children: string }) {
  return (
    <div className="prose">
      <Markdown skipHtml disallowedElements={["img"]}>
        {children}
      </Markdown>
    </div>
  );
}
