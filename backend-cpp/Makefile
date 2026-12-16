CXX = g++
CXXFLAGS = -std=c++17 -O2 -Wall -Wextra

all: server

server: server.cpp
	$(CXX) $(CXXFLAGS) server.cpp -o server

run: server
	./server

clean:
	rm -f server data.json
