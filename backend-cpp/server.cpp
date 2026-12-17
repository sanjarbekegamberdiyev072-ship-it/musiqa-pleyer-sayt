#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>

#include <chrono>
#include <ctime>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

namespace fs = std::filesystem;

namespace {

constexpr int PORT = 3000;
const std::string DB_FILE = "data.json";
const std::string MEDIA_DIR = "media";

const std::string DEFAULT_STATE_JSON = R"JSON({
  "app": "Aetheris Audio — Winter Edition",
  "favorites": [],
  "recentlyPlayed": [],
  "customPlaylists": [],
  "lyricsMap": {},
  "savedTracksMeta": [],
  "bgIndex": 0,
  "snowMode": "storm",
  "speedIndex": 1
})JSON";

std::string currentIsoTime() {
  using namespace std::chrono;
  const auto now = system_clock::now();
  const std::time_t t = system_clock::to_time_t(now);
  std::tm tm_utc{};
#if defined(_WIN32)
  gmtime_s(&tm_utc, &t);
#else
  gmtime_r(&t, &tm_utc);
#endif
  char buf[32];
  std::strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", &tm_utc);
  return std::string(buf);
}

std::string readFileOrDefault(const std::string& path) {
  std::ifstream in(path, std::ios::in | std::ios::binary);
  if (!in.is_open()) {
    std::ofstream out(path, std::ios::out | std::ios::binary);
    out << DEFAULT_STATE_JSON;
    out.close();
    return DEFAULT_STATE_JSON;
  }
  std::ostringstream ss;
  ss << in.rdbuf();
  const std::string content = ss.str();
  return content.empty() ? DEFAULT_STATE_JSON : content;
}

bool writeFileContent(const std::string& path, const std::string& content) {
  std::ofstream out(path, std::ios::out | std::ios::binary | std::ios::trunc);
  if (!out.is_open()) return false;
  out << content;
  return out.good();
}

std::string toLower(std::string s) {
  for (char& c : s) {
    if (c >= 'A' && c <= 'Z') c = static_cast<char>(c - 'A' + 'a');
  }
  return s;
}

std::string trim(const std::string& s) {
  const size_t start = s.find_first_not_of(" \t\r\n");
  if (start == std::string::npos) return "";
  const size_t end = s.find_last_not_of(" \t\r\n");
  return s.substr(start, end - start + 1);
}

std::string urlDecode(const std::string& src) {
  std::string out;
  out.reserve(src.size());
  for (size_t i = 0; i < src.size(); ++i) {
    if (src[i] == '+') {
      out.push_back(' ');
    } else if (src[i] == '%' && i + 2 < src.size()) {
      std::string hex = src.substr(i + 1, 2);
      try {
        out.push_back(static_cast<char>(std::stoi(hex, nullptr, 16)));
        i += 2;
      } catch (...) {
        out.push_back(src[i]);
      }
    } else {
      out.push_back(src[i]);
    }
  }
  return out;
}

std::string getQueryParam(const std::string& queryString, const std::string& key) {
  const std::string prefix = key + "=";
  size_t pos = 0;
  while (pos < queryString.size()) {
    size_t amp = queryString.find('&', pos);
    std::string pair = (amp == std::string::npos)
                           ? queryString.substr(pos)
                           : queryString.substr(pos, amp - pos);
    if (pair.rfind(prefix, 0) == 0) {
      return urlDecode(pair.substr(prefix.size()));
    }
    if (amp == std::string::npos) break;
    pos = amp + 1;
  }
  return "";
}

bool isSafeFilename(const std::string& name) {
  if (name.empty()) return false;
  if (name.find("..") != std::string::npos) return false;
  if (name.find('/') != std::string::npos) return false;
  if (name.find('\\') != std::string::npos) return false;
  return true;
}

std::string getAudioMimeType(const std::string& extLower) {
  if (extLower == ".mp3") return "audio/mpeg";
  if (extLower == ".wav") return "audio/wav";
  if (extLower == ".ogg") return "audio/ogg";
  if (extLower == ".m4a") return "audio/mp4";
  if (extLower == ".flac") return "audio/flac";
  return "application/octet-stream";
}

bool isAudioExtension(const std::string& extLower) {
  return extLower == ".mp3" || extLower == ".wav" || extLower == ".ogg" ||
         extLower == ".m4a" || extLower == ".flac";
}

std::string extractJsonStringField(const std::string& json, const std::string& key) {
  const std::string pattern = "\"" + key + "\"";
  size_t pos = json.find(pattern);
  if (pos == std::string::npos) return "";
  pos = json.find(':', pos + pattern.size());
  if (pos == std::string::npos) return "";
  pos = json.find('"', pos + 1);
  if (pos == std::string::npos) return "";

  std::string result;
  for (size_t i = pos + 1; i < json.size(); ++i) {
    char c = json[i];
    if (c == '\\' && i + 1 < json.size()) {
      ++i;
      result.push_back(json[i]);
    } else if (c == '"') {
      break;
    } else {
      result.push_back(c);
    }
  }
  return result;
}

std::string escapeJson(const std::string& s) {
  std::string out;
  for (char c : s) {
    if (c == '"') out += "\\\"";
    else if (c == '\\') out += "\\\\";
    else if (c == '\n') out += "\\n";
    else if (c == '\r') out += "\\r";
    else out.push_back(c);
  }
  return out;
}

std::string makeIdFromTime() {
  using namespace std::chrono;
  const auto ms = duration_cast<milliseconds>(system_clock::now().time_since_epoch()).count();
  return "pl-" + std::to_string(ms);
}

std::string appendPlaylistToState(const std::string& currentState, const std::string& plName, const std::string& plId) {
  const std::string finalId = plId.empty() ? makeIdFromTime() : plId;
  const std::string newItem = "{\"id\":\"" + escapeJson(finalId) + "\",\"name\":\"" + escapeJson(plName) + "\",\"trackIds\":[]}";

  const std::string key = "\"customPlaylists\"";
  size_t keyPos = currentState.find(key);
  if (keyPos == std::string::npos) return currentState;

  size_t arrStart = currentState.find('[', keyPos + key.size());
  if (arrStart == std::string::npos) return currentState;

  int depth = 0;
  size_t arrEnd = std::string::npos;
  for (size_t i = arrStart; i < currentState.size(); ++i) {
    if (currentState[i] == '[') ++depth;
    else if (currentState[i] == ']') {
      --depth;
      if (depth == 0) {
        arrEnd = i;
        break;
      }
    }
  }
  if (arrEnd == std::string::npos) return currentState;

  const std::string inside = trim(currentState.substr(arrStart + 1, arrEnd - arrStart - 1));
  std::string updated = currentState;
  if (inside.empty()) {
    updated.insert(arrEnd, newItem);
  } else {
    updated.insert(arrEnd, "," + newItem);
  }
  return updated;
}

std::string buildHttpResponse(int statusCode, const std::string& statusText, const std::string& jsonBody) {
  std::ostringstream res;
  res << "HTTP/1.1 " << statusCode << " " << statusText << "\r\n"
      << "Content-Type: application/json; charset=utf-8\r\n"
      << "Access-Control-Allow-Origin: *\r\n"
      << "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
      << "Access-Control-Allow-Headers: Content-Type\r\n"
      << "Content-Length: " << jsonBody.size() << "\r\n"
      << "Connection: close\r\n\r\n"
      << jsonBody;
  return res.str();
}

std::string buildBinaryResponse(const std::string& filePath, const std::string& filename, bool asAttachment) {
  std::ifstream file(filePath, std::ios::in | std::ios::binary);
  if (!file.is_open()) {
    return buildHttpResponse(404, "Not Found", "{\"ok\":false,\"error\":\"Fayl topilmadi\"}");
  }
  std::ostringstream ss;
  ss << file.rdbuf();
  const std::string data = ss.str();

  const std::string extLower = toLower(fs::path(filename).extension().string());
  const std::string mime = getAudioMimeType(extLower);

  std::ostringstream res;
  res << "HTTP/1.1 200 OK\r\n"
      << "Content-Type: " << mime << "\r\n"
      << "Access-Control-Allow-Origin: *\r\n"
      << "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
      << "Access-Control-Allow-Headers: Content-Type\r\n";
  if (asAttachment) {
    res << "Content-Disposition: attachment; filename=\"" << filename << "\"\r\n";
  }
  res << "Content-Length: " << data.size() << "\r\n"
      << "Connection: close\r\n\r\n"
      << data;
  return res.str();
}

std::string searchMediaFilesJson(const std::string& query) {
  if (!fs::exists(MEDIA_DIR)) {
    fs::create_directories(MEDIA_DIR);
  }

  const std::string qLower = toLower(trim(query));
  std::ostringstream items;
  int count = 0;

  for (const auto& entry : fs::directory_iterator(MEDIA_DIR)) {
    if (!entry.is_regular_file()) continue;
    const std::string extLower = toLower(entry.path().extension().string());
    if (!isAudioExtension(extLower)) continue;

    const std::string filename = entry.path().filename().string();
    const std::string stem = entry.path().stem().string();

    if (qLower.empty() || toLower(filename).find(qLower) != std::string::npos) {
      if (count > 0) items << ",";
      items << "{"
            << "\"file\":\"" << escapeJson(filename) << "\","
            << "\"title\":\"" << escapeJson(stem) << "\","
            << "\"size\":" << entry.file_size() << ","
            << "\"streamUrl\":\"/api/stream?file=" << escapeJson(filename) << "\","
            << "\"downloadUrl\":\"/api/download?file=" << escapeJson(filename) << "\""
            << "}";
      ++count;
    }
  }

  std::ostringstream out;
  out << "{\"ok\":true,\"count\":" << count << ",\"tracks\":[" << items.str() << "]}";
  return out.str();
}

void handleClient(int clientFd) {
  std::string rawRequest;
  char buffer[4096];
  ssize_t bytesRead;

  size_t headerEnd = std::string::npos;
  int contentLength = 0;

  while ((bytesRead = recv(clientFd, buffer, sizeof(buffer), 0)) > 0) {
    rawRequest.append(buffer, static_cast<size_t>(bytesRead));
    headerEnd = rawRequest.find("\r\n\r\n");
    if (headerEnd != std::string::npos) {
      const std::string headers = rawRequest.substr(0, headerEnd);
      const std::string lowerHeaders = toLower(headers);
      const std::string clKey = "content-length:";
      size_t clPos = lowerHeaders.find(clKey);
      if (clPos != std::string::npos) {
        size_t valStart = clPos + clKey.size();
        size_t valEnd = lowerHeaders.find("\r\n", valStart);
        std::string valStr = trim(lowerHeaders.substr(valStart, valEnd - valStart));
        try {
          contentLength = std::stoi(valStr);
        } catch (...) {
          contentLength = 0;
        }
      }
      const size_t bodyStart = headerEnd + 4;
      if (static_cast<int>(rawRequest.size() - bodyStart) >= contentLength) {
        break;
      }
    }
  }

  if (rawRequest.empty()) {
    close(clientFd);
    return;
  }

  std::istringstream reqStream(rawRequest);
  std::string method, target, version;
  reqStream >> method >> target >> version;

  const size_t qPos = target.find('?');
  const std::string path = (qPos == std::string::npos) ? target : target.substr(0, qPos);
  const std::string queryString = (qPos == std::string::npos) ? "" : target.substr(qPos + 1);

  std::string body;
  if (headerEnd != std::string::npos) {
    const size_t bodyStart = headerEnd + 4;
    if (bodyStart < rawRequest.size()) {
      body = rawRequest.substr(bodyStart, static_cast<size_t>(contentLength > 0 ? contentLength : static_cast<int>(rawRequest.size() - bodyStart)));
    }
  }

  std::string response;
  if (method == "OPTIONS") {
    response = buildHttpResponse(204, "No Content", "");
  } else if (method == "GET" && path == "/api/health") {
    response = buildHttpResponse(200, "OK", "{\"ok\":true,\"service\":\"Aetheris Audio C++ Backend\"}");
  } else if (method == "GET" && path == "/api/state") {
    const std::string stateJson = readFileOrDefault(DB_FILE);
    response = buildHttpResponse(200, "OK", "{\"ok\":true,\"state\":" + stateJson + "}");
  } else if (method == "POST" && path == "/api/state") {
    if (trim(body).empty() || trim(body).front() != '{') {
      response = buildHttpResponse(400, "Bad Request", "{\"ok\":false,\"error\":\"Yaroqli JSON obyekti yuboring\"}");
    } else {
      writeFileContent(DB_FILE, body);
      response = buildHttpResponse(200, "OK", "{\"ok\":true,\"updatedAt\":\"" + currentIsoTime() + "\",\"state\":" + body + "}");
    }
  } else if (method == "POST" && path == "/api/playlists") {
    const std::string plName = trim(extractJsonStringField(body, "name"));
    const std::string plId = trim(extractJsonStringField(body, "id"));
    if (plName.empty()) {
      response = buildHttpResponse(400, "Bad Request", "{\"ok\":false,\"error\":\"Pleylist nomi majburiy\"}");
    } else {
      const std::string current = readFileOrDefault(DB_FILE);
      const std::string nextState = appendPlaylistToState(current, plName, plId);
      writeFileContent(DB_FILE, nextState);
      response = buildHttpResponse(200, "OK", "{\"ok\":true,\"state\":" + nextState + "}");
    }
  } else if (method == "GET" && path == "/api/search") {
    const std::string q = getQueryParam(queryString, "q");
    response = buildHttpResponse(200, "OK", searchMediaFilesJson(q));
  } else if (method == "GET" && (path == "/api/download" || path == "/api/stream")) {
    const std::string filename = getQueryParam(queryString, "file");
    if (!isSafeFilename(filename)) {
      response = buildHttpResponse(400, "Bad Request", "{\"ok\":false,\"error\":\"Noto'g'ri fayl nomi\"}");
    } else {
      const std::string fullPath = (fs::path(MEDIA_DIR) / filename).string();
      const bool asAttachment = (path == "/api/download");
      response = buildBinaryResponse(fullPath, filename, asAttachment);
    }
  } else {
    response = buildHttpResponse(404, "Not Found", "{\"ok\":false,\"error\":\"Endpoint topilmadi\"}");
  }

  send(clientFd, response.data(), response.size(), 0);
  close(clientFd);
}

}  // namespace

int main() {
  if (!fs::exists(MEDIA_DIR)) {
    fs::create_directories(MEDIA_DIR);
  }

  const int serverFd = socket(AF_INET, SOCK_STREAM, 0);
  if (serverFd < 0) {
    std::cerr << "Socket yaratishda xatolik\n";
    return 1;
  }

  int opt = 1;
  setsockopt(serverFd, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));

  sockaddr_in addr{};
  addr.sin_family = AF_INET;
  addr.sin_addr.s_addr = INADDR_ANY;
  addr.sin_port = htons(PORT);

  if (bind(serverFd, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) < 0) {
    std::cerr << "Port " << PORT << " ga ulanib bo'lmadi\n";
    close(serverFd);
    return 1;
  }

  if (listen(serverFd, 16) < 0) {
    std::cerr << "Listen xatoligi\n";
    close(serverFd);
    return 1;
  }

  std::cout << "Aetheris Audio C++ backend ishga tushdi: http://localhost:" << PORT << "\n";

  while (true) {
    const int clientFd = accept(serverFd, nullptr, nullptr);
    if (clientFd >= 0) {
      handleClient(clientFd);
    }
  }

  close(serverFd);
  return 0;
}
