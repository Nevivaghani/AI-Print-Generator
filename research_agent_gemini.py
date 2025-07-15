# import os
# from crewai import Agent, Task, Crew
# from crewai.tools import BaseTool
# from ddgs import DDGS
# from dotenv import load_dotenv
# from langchain_groq import ChatGroq
# from langchain_core.messages import HumanMessage

# # === LOAD ENV ===
# load_dotenv()
# GROQ_API_KEY = os.getenv("GROQ_API_KEY")
# if not GROQ_API_KEY:
#     raise ValueError("GROQ_API_KEY not found in environment variables")

# # === Create a simple wrapper to fix LLM return structure ===
# class GroqLLMSimple:
#     def __init__(self):
#         self.llm = ChatGroq(
#             groq_api_key=GROQ_API_KEY,
#             model_name="llama3-70b-8192",
#             temperature=0.7,
#             max_tokens=1024
#         )

#     def invoke(self, prompt):
#         response = self.llm.invoke(HumanMessage(content=prompt))
#         return response.content

# # === Instantiate LLM ===
# groq_llm = GroqLLMSimple()

# # === Web Search Tool ===
# class WebSearchTool(BaseTool):
#     name: str = "DuckDuckGo Search Tool"
#     description: str = "Searches DuckDuckGo for relevant info."

#     def _run(self, query: str) -> str:
#         results = DDGS(query, max_results=5)
#         if not results:
#             return "No results found."
#         summary = ""
#         for r in results:
#             summary += f"➤ {r['title']}: {r['body']} ({r['href']})\n"
#         return summary

# search_tool = WebSearchTool()

# # === Agents ===
# planner = Agent(
#     role="Planner",
#     goal="Break down research query into subtasks",
#     backstory="You're a strategic planner who breaks research into manageable parts.",
#     llm=groq_llm,
#     verbose=True
# )

# researcher = Agent(
#     role="Researcher",
#     goal="Collect detailed information from the internet",
#     backstory="You're a research specialist who uses online tools to collect information.",
#     tools=[search_tool],
#     llm=groq_llm,
#     verbose=True
# )

# summarizer = Agent(
#     role="Summarizer",
#     goal="Summarize research using ➤ bullet points and URLs",
#     backstory="You're a content writer who turns raw research into clear summaries.",
#     llm=groq_llm,
#     verbose=True
# )

# # === CREW BUILDER ===
# def build_crew(query):
#     task1 = Task(
#         description=f"Create a plan to research '{query}'. List subtasks and specific info to collect.",
#         expected_output="A clear list of subtasks for research.",
#         agent=planner
#     )

#     task2 = Task(
#         description=f"Using the subtasks, collect data about '{query}' from DuckDuckGo.",
#         expected_output="A collection of facts and data with URLs.",
#         agent=researcher,
#         context=[task1]
#     )

#     task3 = Task(
#         description=f"Summarize the findings on '{query}' using ➤ bullet points and include URLs.",
#         expected_output="A concise summary with bullet points and links.",
#         agent=summarizer,
#         context=[task2]
#     )

#     return Crew(
#         agents=[planner, researcher, summarizer],
#         tasks=[task1, task2, task3],
#         verbose=True
#     )

# # === MAIN RUN LOOP ===
# if __name__ == "__main__":
#     while True:
#         query = input("\n💬 What do you want to research? (type 'exit' to quit): ")
#         if query.lower() == "exit":
#             break
#         try:
#             crew = build_crew(query)
#             result = crew.kickoff()
#             print("\n📄 Final Summary:\n", result)
#         except Exception as e:
#             print(f"\n❌ Error occurred:\n{e}")




# Add memory component to the code
# ADD URL INFO
# MAKE IT MORE BETTER
# ADD EMAIL THING THAT CREEATE MAIL AND SEND IT TO GIVEN EMAIL
# CREATE STREAMLIT UI
# USE ReACT FRAMEWORK TO CREATE AGENTIC AI
# ADD MORE TOOLS LIKE GOOGLE SEARCH, BING SEARCH, ETC.
# Should give only information user asked - ex. taylor swift networth



import os
import dotenv
from ddgs import DDGS
from typing import TypedDict
from langgraph.graph import StateGraph, END
from langchain_core.runnables import Runnable
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

# Web scraping dependencies
import requests
from azure.cognitiveservices.search.websearch import WebSearchClient
from msrest.authentication import CognitiveServicesCredentials

# === Load environment ===
dotenv.load_dotenv()
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    raise ValueError("Missing GROQ_API_KEY in .env")

# === LLM ===
llm = ChatGroq(
    groq_api_key=GROQ_API_KEY,
    model_name="llama3-70b-8192",
    temperature=0.5,
)

# === Agent State ===
class AgentState(TypedDict):
    query: str
    engine: str 
    subtasks: str
    research: str
    summary: str
    history: str

# === Search Engines ===
def duckduckgo_search(query: str) -> str:
    with DDGS() as ddgs:
        results = ddgs.text(query, max_results=5)
        if not results:
            return "No results from DuckDuckGo."
        return "\n".join(f"➤ {r['title']}: {r['body']} ({r['href']})" for r in results)
    

def bing_search_api(query: str) -> str:
    BING_API_KEY = os.getenv("BING_API_KEY")
    if not BING_API_KEY:
        raise ValueError("Missing BING_API_KEY in .env")
    
    client = WebSearchClient(
        endpoint="https://api.bing.microsoft.com",
        credentials=CognitiveServicesCredentials(BING_API_KEY)
    )
    result = client.web.search(query=query)
    if not result.web_pages:
        return "No results from Bing API."
    return "\n".join(f"➤ {page.name}: {page.snippet} ({page.url})" for page in result.web_pages.value[:5])


def google_search_serper(query: str) -> str:
    SERPER_API_KEY = os.getenv("SERPER_API_KEY")
    if not SERPER_API_KEY:
        raise ValueError("Missing SERPER_API_KEY in .env")

    url = "https://google.serper.dev/search"
    headers = {
        "X-API-KEY": SERPER_API_KEY,
        "Content-Type": "application/json"
    }
    data = {"q": query}

    response = requests.post(url, headers=headers, json=data)
    if response.status_code != 200:
        return f"Serper API error: {response.text}"

    results = response.json()
    if "organic" not in results:
        return "No results from Google search."

    return "\n".join(
        f"➤ {r['title']}: {r['snippet']} ({r['link']})"
        for r in results["organic"][:5]
    )

# === Planner Agent ===
planner_prompt = ChatPromptTemplate.from_messages([
    ("system", "You are a planner who breaks down research into subtasks using past context."),
    ("human", "Context so far:\n{history}\n\nNow break this research question into subtasks:\n{query}")
])
planner_node: Runnable = planner_prompt | llm | StrOutputParser()
def planner(state: AgentState):
    # prompt_input = f"""Past context:\n{state.get('history', '')}

    #     Now, break this research into subtasks:\n\n{state['query']}
    # """
    # subtasks = planner_node.invoke({"query": prompt_input})
    subtasks = planner_node.invoke({
        "query": state["query"],
        "history": state.get("history", "")
    })  
    return {"subtasks": subtasks}


# === Researcher Agent ===
def researcher(state: AgentState):
    # query = f"{state['query']} \n\n(Past context: {state.get('history', '')})"
    query = f"{state.get('history', '')}\n\nFollow-up: {state['query']}"
    engine = state["engine"].lower()

    if engine == "bing":
        research = bing_search_api(query)
    elif engine == "chrome":
        research = google_search_serper(query)
    else:
        research = duckduckgo_search(query)

    return {"research": research}

# === Summarizer Agent ===
summarizer_prompt = ChatPromptTemplate.from_messages([
    ("system", "You summarize research into clean bullet points, considering previous context."),
    ("human", "Past context:\n{history}\n\nNew research to summarize:\n{research}")
])
summarizer_node: Runnable = summarizer_prompt | llm | StrOutputParser()
def summarizer(state: AgentState):
    full_context = f"""Previous context:\n{state.get('history', '')}

        New Research:\n{state['research']}
    """
    # summary = summarizer_node.invoke({"research": full_context})
    summary = summarizer_node.invoke({
        "research": state["research"],
        "history": state.get("history", "")
    })

    # Append current session to memory
    # new_history = state.get("history", "") + f"\n\nUser: {state['query']}\nSummary: {summary}\n"
    previous = state.get("history", "")
    new_entry = f"🧠 User: {state['query']}\n📄 Summary:\n{summary}\n"
    new_history = f"{previous}\n\n{new_entry}"

    return {"summary": summary, "history": new_history}

# === Build Graph ===
workflow = StateGraph(AgentState)
workflow.add_node("planner", planner)
workflow.add_node("researcher", researcher)
workflow.add_node("summarizer", summarizer)

workflow.set_entry_point("planner")
workflow.add_edge("planner", "researcher")
workflow.add_edge("researcher", "summarizer")
workflow.add_edge("summarizer", END)

graph = workflow.compile()

# === Main Run Loop ===
if __name__ == "__main__":
    history = ""
    while True:
        query = input("\n💬 What do you want to research? (type 'exit' to quit): ")
        if query.lower() == "exit":
            break

        engine = input("🌐 Which browser to use? (duckduckgo / bing / chrome): ").strip().lower()
        if engine not in ["duckduckgo", "bing", "chrome"]:
            print("❌ Invalid engine. Defaulting to DuckDuckGo.")
            engine = "duckduckgo"

        result = graph.invoke({
            "query": query,
            "engine": engine,
            "history": history
        })

        history = result["history"]  # 🧠 Preserve updated memory
        print("\n📄 Final Summary:\n", result["summary"])